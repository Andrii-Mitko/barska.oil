import { reportClientError } from "@/lib/monitoring/reportClientError";

window.addEventListener("error", (event) => {
  void reportClientError(event.error);
});

window.addEventListener("unhandledrejection", (event) => {
  void reportClientError(event.reason);
});
