const STORAGE_KEY = "barska-analytics-off";
const CHANGE_EVENT = "barska-analytics-change";

export function isAnalyticsOff(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    // Браузер заборонив доступ до пам'яті — вибір прочитати не можемо
    return false;
  }
}

export function subscribeToAnalyticsChoice(onChange: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);

  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function removeAnalyticsCookies(): void {
  // Google Analytics ставить cookie на основний домен: .barskaoil.com.ua
  const { hostname } = window.location;

  for (const cookie of document.cookie.split("; ")) {
    const name = cookie.split("=")[0];
    if (!name.startsWith("_ga")) continue;

    document.cookie = `${name}=; path=/; max-age=0`;
    document.cookie = `${name}=; path=/; domain=.${hostname}; max-age=0`;
  }
}

/** Повертає false, якщо браузер не дав зберегти вибір */
export function setAnalyticsOff(isOff: boolean): boolean {
  try {
    if (isOff) {
      localStorage.setItem(STORAGE_KEY, "1");
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    return false;
  }

  if (isOff) removeAnalyticsCookies();
  window.dispatchEvent(new Event(CHANGE_EVENT));

  return true;
}
