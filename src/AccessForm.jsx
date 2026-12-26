import React, { useState } from "react";
import { ArrowRight, FolderLock, Mail, X } from "lucide-react";

export function AccessForm({ db, close, direct = false, usage = false }) {
  const [busy, setBusy] = useState(false);
  const [error, fail] = useState("");
  const [requested, setRequested] = useState(false);
  async function send(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const confirm = e.nativeEvent.submitter?.value === "confirm";
    if (busy || !form.elements.email.reportValidity()) return;
    if (!confirm && !form.reportValidity()) return;
    setBusy(true);
    fail("");
    try {
      if (!db) return fail("Accesso non configurato per questo ambiente.");
      const email = form.elements.email.value.trim();
      if (confirm) {
        const { error } = await db.auth.resend({
          type: "signup",
          email,
          options: { emailRedirectTo: window.location.origin + "/" },
        });
        if (error) throw error;
        setRequested(true);
      } else {
        const { error } = await db.auth.signInWithPassword({
          email,
          password: form.elements.password.value,
        });
        if (error) throw error;
      }
    } catch (err) {
      if (err.code === "email_not_confirmed")
        fail(
          "Conferma prima l’indirizzo email. Puoi richiedere il messaggio qui sotto.",
        );
      else if (err.status === 429)
        fail("Troppe richieste. Attendi qualche minuto prima di riprovare.");
      else
        fail(
          confirm
            ? "Richiesta non riuscita. Controlla l’indirizzo e riprova."
            : "Accesso non riuscito. Verifica email e password.",
        );
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="access" onSubmit={send} noValidate>
      {direct && (
        <div className="accessIcon">
          <FolderLock /> {usage ? "Consumi Supabase" : "Progetto privato"}
        </div>
      )}
      <h2>
        Accedi a Cost Analysis
        {!direct && (
          <button
            type="button"
            aria-label="Chiudi"
            disabled={busy}
            onClick={close}
          >
            <X />
          </button>
        )}
      </h2>
      <small>
        {usage
          ? "Accedi per vedere i consumi e le fatture Supabase del tuo spazio."
          : direct
            ? "Dopo l’accesso si aprirà direttamente la scheda del progetto."
            : "Usa l’account collegato ai tuoi progetti."}
      </small>
      <label>
        Email
        <input
          name="email"
          type="email"
          autoComplete="username"
          required
          disabled={busy}
          onChange={() => {
            setRequested(false);
            fail("");
          }}
        />
      </label>
      <label>
        Password
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          disabled={busy}
        />
      </label>
      {error && <div role="alert">{error}</div>}
      <button className="primary" type="submit" value="login" disabled={busy}>
        Accedi <ArrowRight />
      </button>
      <div className="activation">
        {requested ? (
          <div role="status">
            Richiesta ricevuta. Se l’account è in attesa di conferma, controlla
            la posta e lo spam. Apri il link ricevuto, poi torna qui e accedi.
          </div>
        ) : (
          <>
            <small>
              Devi ancora confermare l’account? Inserisci solo l’email e
              richiedi il messaggio di conferma.
            </small>
            <button type="submit" value="confirm" disabled={busy}>
              <Mail />
              Richiedi conferma
            </button>
          </>
        )}
      </div>
    </form>
  );
}

export function AdminAccount({ db, close }) {
  const [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [done, finish] = useState(false);
  async function save(e) {
    e.preventDefault();
    if (busy) return;
    const { current, next, repeat } = e.currentTarget.elements;
    if (next.value !== repeat.value)
      return fail("Le nuove password non coincidono.");
    if (next.value === current.value)
      return fail("Scegli una password diversa da quella attuale.");
    wait(true);
    fail("");
    try {
      const { error } = await db.auth.updateUser({
        current_password: current.value,
        password: next.value,
      });
      if (error) throw error;
      finish(true);
    } catch {
      fail(
        "Modifica non riuscita. Verifica la password attuale e prova ad accedere di nuovo.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <form className="access" onSubmit={save}>
      <h2>
        Amministratore
        <button
          type="button"
          aria-label="Chiudi"
          onClick={close}
          disabled={busy}
        >
          <X />
        </button>
      </h2>
      {done ? (
        <div role="status">Password aggiornata.</div>
      ) : (
        <>
          <small>
            Puoi gestire i progetti e i dati di questo spazio in Cost Analysis.
          </small>
          <label>
            Password attuale
            <input
              type="password"
              autoComplete="current-password"
              name="current"
              required
            />
          </label>
          <label>
            Nuova password
            <input
              type="password"
              autoComplete="new-password"
              name="next"
              required
              minLength={12}
              placeholder="Almeno 12 caratteri"
            />
          </label>
          <label>
            Ripeti la nuova password
            <input
              type="password"
              autoComplete="new-password"
              name="repeat"
              required
              minLength={12}
            />
          </label>
          {error && <div role="alert">{error}</div>}
          <button type="submit" className="primary" disabled={busy}>
            Cambia password
          </button>
        </>
      )}
    </form>
  );
}
