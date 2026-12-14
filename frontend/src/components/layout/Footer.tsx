import { Link } from "react-router-dom";
import { Code2, Github, Mail } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-slate-800/80 bg-[#050811] text-slate-400">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-4 lg:px-8">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2.5 text-white">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-sky-500">
              <Code2 className="h-4 w-4 text-white" aria-hidden="true" />
            </div>
            <span className="text-base font-bold">RefactorMate</span>
          </div>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-400">
            AI-powered code analysis and refactoring workspace built for engineers who want cleaner architecture, fewer code smells, and transparent explanations.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-4 text-xs">
            <a
              href="https://github.com/shaiksuhail-18/refactormate-ai-refactoring"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-slate-300 transition hover:text-white"
            >
              <Github className="h-4 w-4" aria-hidden="true" />
              GitHub Repository
            </a>
            <a
              href="mailto:us1846@srmist.edu.in"
              className="inline-flex items-center gap-1.5 text-slate-300 transition hover:text-white"
            >
              <Mail className="h-4 w-4" aria-hidden="true" />
              Contact Developer
            </a>
          </div>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-200">Platform</h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link to="/workspace" className="hover:text-white">Refactoring Workspace</Link></li>
            <li><Link to="/analyzer" className="hover:text-white">AI Code Analyzer</Link></li>
            <li><Link to="/compare" className="hover:text-white">Code Comparison</Link></li>
            <li><Link to="/dashboard" className="hover:text-white">Developer Dashboard</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-200">Resources</h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link to="/docs" className="hover:text-white">Documentation & Architecture</Link></li>
            <li><Link to="/register" className="hover:text-white">Create Account</Link></li>
            <li><Link to="/login" className="hover:text-white">Sign In</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-900 px-4 py-5 text-center text-xs text-slate-500">
        RefactorMate — Built with React, TypeScript, Monaco Editor, FastAPI & Configurable AI Providers.
      </div>
    </footer>
  );
}
