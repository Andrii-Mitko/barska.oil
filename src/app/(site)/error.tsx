"use client";

import ErrorMessage from "@/components/ui/ErrorMessage/ErrorMessage";

interface SiteErrorProps {
  error: unknown;
  retry: () => void;
}

export default function SiteError({ error, retry }: SiteErrorProps) {
  return <ErrorMessage error={error} retry={retry} />;
}
