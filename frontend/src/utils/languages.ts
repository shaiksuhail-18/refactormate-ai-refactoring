import type { SupportedLanguage } from "../types";

export interface LanguageConfig {
  id: SupportedLanguage;
  label: string;
  monacoId: string;
  extension: string;
  badge: string;
  starterCode: string;
}

export const SUPPORTED_LANGUAGES: LanguageConfig[] = [
  {
    id: "python",
    label: "Python",
    monacoId: "python",
    extension: ".py",
    badge: "PY",
    starterCode: `def f(a, b):
    c = a + b
    return c


def calc_total(items):
    t = 0
    for i in range(len(items)):
        if items[i]["active"] == True:
            t = t + items[i]["price"] * items[i]["qty"]
    return t
`,
  },
  {
    id: "javascript",
    label: "JavaScript",
    monacoId: "javascript",
    extension: ".js",
    badge: "JS",
    starterCode: `function getUsers(list) {
  var out = [];
  for (var i = 0; i < list.length; i++) {
    if (list[i].active == true) {
      var u = list[i];
      out.push({ id: u.id, name: u.first + " " + u.last });
    }
  }
  return out;
}
`,
  },
  {
    id: "typescript",
    label: "TypeScript",
    monacoId: "typescript",
    extension: ".ts",
    badge: "TS",
    starterCode: `export function findOrder(orders: any[], id: any) {
  let found = null;
  for (let i = 0; i < orders.length; i++) {
    if (orders[i].id == id) {
      found = orders[i];
    }
  }
  return found;
}
`,
  },
  {
    id: "java",
    label: "Java",
    monacoId: "java",
    extension: ".java",
    badge: "JAVA",
    starterCode: `import java.util.ArrayList;
import java.util.List;

public class InvoiceHelper {
    public static double sum(List<Double> nums) {
        double s = 0;
        for (int i = 0; i < nums.size(); i++) {
            if (nums.get(i) != null) {
                s = s + nums.get(i);
            }
        }
        return s;
    }
}
`,
  },
  {
    id: "c",
    label: "C",
    monacoId: "c",
    extension: ".c",
    badge: "C",
    starterCode: `#include <stdio.h>
#include <string.h>

void copy_tag(char *dst, const char *src) {
    strcpy(dst, src);
    printf("Tag: %s\\n", dst);
}
`,
  },
  {
    id: "cpp",
    label: "C++",
    monacoId: "cpp",
    extension: ".cpp",
    badge: "C++",
    starterCode: `#include <vector>

int sumEven(std::vector<int> v) {
    int s = 0;
    for (int i = 0; i < (int)v.size(); i++) {
        if (v[i] % 2 == 0) {
            s = s + v[i];
        }
    }
    return s;
}
`,
  },
  {
    id: "sql",
    label: "SQL",
    monacoId: "sql",
    extension: ".sql",
    badge: "SQL",
    starterCode: `SELECT *
FROM orders o, users u
WHERE o.user_id = u.id
  AND YEAR(o.created_at) = 2025
  AND o.status != 'cancelled';
`,
  },
];

export function getLanguageConfig(lang: SupportedLanguage): LanguageConfig {
  return SUPPORTED_LANGUAGES.find((item) => item.id === lang) || SUPPORTED_LANGUAGES[0];
}

export function downloadCodeFile(code: string, baseName: string, language: SupportedLanguage): void {
  const cfg = getLanguageConfig(language);
  const cleanBase = baseName.replace(/\.[^/.]+$/, "").replace(/[^a-zA-Z0-9._-]/g, "_") || "refactored_code";
  const filename = `${cleanBase}_refactored${cfg.extension}`;
  const blob = new Blob([code], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
