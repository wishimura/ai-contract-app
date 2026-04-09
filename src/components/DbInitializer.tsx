"use client";

import { useEffect, useRef } from "react";

export function DbInitializer() {
  const initialized = useRef(false);

  useEffect(() => {
    if (!initialized.current) {
      initialized.current = true;
      fetch("/api/init", { method: "POST" }).catch(console.error);
    }
  }, []);

  return null;
}
