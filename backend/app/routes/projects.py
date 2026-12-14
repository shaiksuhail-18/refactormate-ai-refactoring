"""Project CRUD routes for organizing code analysis and refactoring sessions."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import ActivityLog, Project
from app.schemas import ProjectCreateRequest, ProjectResponse, ProjectUpdateRequest
from app.utils.client_id import require_workspace

router = APIRouter(prefix="/projects", tags=["projects"])


def to_project_response(project: Project) -> ProjectResponse:
    sessions = project.sessions or []
    latest_score = None
    for s in sorted(sessions, key=lambda x: x.updated_at, reverse=True):
        if s.refactorings and s.refactorings[0].quality_score_after is not None:
            latest_score = s.refactorings[0].quality_score_after
            break
        if s.analyses:
            latest_score = s.analyses[0].quality_score
            break

    return ProjectResponse(
        id=project.id,
        name=project.name,
        description=project.description,
        primary_language=project.primary_language,
        session_count=len(sessions),
        latest_quality_score=latest_score,
        created_at=project.created_at,
        updated_at=project.updated_at,
    )


@router.get("", response_model=list[ProjectResponse])
def list_projects(
    client_id: str = Depends(require_workspace),
    db: Session = Depends(get_db),
) -> list[ProjectResponse]:
    """List all projects in the current workspace."""
    projects = (
        db.query(Project)
        .filter(Project.client_id == client_id)
        .order_by(Project.updated_at.desc())
        .all()
    )
    return [to_project_response(p) for p in projects]


@router.post("", response_model=ProjectResponse, status_code=status.HTTP_201_CREATED)
def create_project(
    payload: ProjectCreateRequest,
    client_id: str = Depends(require_workspace),
    db: Session = Depends(get_db),
) -> ProjectResponse:
    """Create a new project workspace."""
    project = Project(
        client_id=client_id,
        name=payload.name.strip(),
        description=payload.description.strip(),
        primary_language=payload.primary_language,
    )
    db.add(project)
    db.flush()
    db.add(
        ActivityLog(
            client_id=client_id,
            project_id=project.id,
            action_type="project_created",
            description=f"Created project '{project.name}' ({project.primary_language}).",
        )
    )
    db.commit()
    db.refresh(project)
    return to_project_response(project)


@router.get("/{project_id}", response_model=ProjectResponse)
def get_project(
    project_id: int,
    client_id: str = Depends(require_workspace),
    db: Session = Depends(get_db),
) -> ProjectResponse:
    """Retrieve a single project by ID."""
    project = (
        db.query(Project)
        .filter(Project.id == project_id, Project.client_id == client_id)
        .first()
    )
    if project is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.")
    return to_project_response(project)


@router.patch("/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: int,
    payload: ProjectUpdateRequest,
    client_id: str = Depends(require_workspace),
    db: Session = Depends(get_db),
) -> ProjectResponse:
    """Update project metadata."""
    project = (
        db.query(Project)
        .filter(Project.id == project_id, Project.client_id == client_id)
        .first()
    )
    if project is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.")

    if payload.name is not None:
        project.name = payload.name.strip()
    if payload.description is not None:
        project.description = payload.description.strip()
    if payload.primary_language is not None:
        project.primary_language = payload.primary_language

    db.commit()
    db.refresh(project)
    return to_project_response(project)


@router.delete("/{project_id}")
def delete_project(
    project_id: int,
    client_id: str = Depends(require_workspace),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    """Delete a project and its sessions."""
    project = (
        db.query(Project)
        .filter(Project.id == project_id, Project.client_id == client_id)
        .first()
    )
    if project is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.")

    name = project.name
    db.delete(project)
    db.add(
        ActivityLog(
            client_id=client_id,
            action_type="project_deleted",
            description=f"Deleted project '{name}'.",
        )
    )
    db.commit()
    return {"message": f"Project '{name}' deleted."}
