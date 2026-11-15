"use client";
import { useState } from "react";
import { Lock, Eye, EyeOff } from "lucide-react";

export function PasswordInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Lock className="absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-muted" />
      <input {...props} type={show ? "text" : "password"} className="input py-3.5 pr-12 pl-12" />
      <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"} className="absolute top-1/2 right-3 -translate-y-1/2 rounded-lg p-1 text-muted hover:text-ink">
        {show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
      </button>
    </div>
  );
}
