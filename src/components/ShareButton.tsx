"use client";

import { useState } from "react";

export default function ShareButton({ canvasId }: { canvasId: string }) {
  const [emails, setEmails] = useState<string[] | null>(null);
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");

  const call = async (method = "GET", target?: string) => {
    const response = await fetch(`/api/canvases/${canvasId}/shares`, {
      method,
      body: target ? JSON.stringify({ email: target }) : undefined,
    });
    const data = await response.json();
    setError(response.ok ? "" : data.error);
    if (response.ok) {
      setEmails(data.emails);
      if (method === "POST") setEmail("");
    }
  };

  return (
    <div className="share-menu">
      <button className="editor-toolbar-button" type="button" onClick={() => (emails ? setEmails(null) : void call())}>Share</button>
      {emails && (
        <div className="share-panel">
          <input type="email" value={email} placeholder="name@qbitlabs.co.in" aria-label="Colleague’s email"
            onChange={(event) => setEmail(event.target.value)} />
          <button className="quiet-button" type="button" onClick={() => void call("POST", email)}>Add</button>
          {error && <p role="alert">{error}</p>}
          {emails.map((item) => (
            <p key={item}>{item} <button type="button" onClick={() => void call("DELETE", item)}>Remove</button></p>
          ))}
        </div>
      )}
    </div>
  );
}
