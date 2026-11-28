const KEY = "viral-isolation:name";

export function savedName() {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}

export function rememberName(name: string) {
  try {
    localStorage.setItem(KEY, name);
  } catch {
    // Storage can be blocked. The name still travels with this visit.
  }
}
