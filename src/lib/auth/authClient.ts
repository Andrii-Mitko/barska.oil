import { createAuthClient } from "better-auth/react";
import { emailOTPClient } from "better-auth/client/plugins";

export const authClient = createAuthClient({
  plugins: [emailOTPClient()],
  // Сесію в шапці не перепитуємо при кожному поверненні на вкладку
  sessionOptions: { refetchOnWindowFocus: false },
});
