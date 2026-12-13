import { useState } from "react";
import { supabase } from "../lib/supabaseClient";

const ROLES = [
  {
    id: "homeowner",
    title: "Homeowner",
    description: "Explore a house build budget and understand the main costs.",
  },
  {
    id: "builder",
    title: "Builder",
    description: "Prepare project quantities, trade costs, and a build programme.",
  },
  {
    id: "quantity-surveyor",
    title: "Quantity Surveyor",
    description: "Review measured items, rates, estimate detail, and compliance.",
  },
];

async function loadProfile(user) {
  const { data, error } = await supabase
    .from("profiles")
    .select("username, role, requested_role")
    .eq("id", user.id)
    .single();
  if (error) {
    throw new Error(
      "Your account profile could not be loaded. Confirm the Supabase migration has been applied."
    );
  }
  if (!ROLES.some((role) => role.id === data.role)) {
    throw new Error("Your account has an unsupported role. Contact an administrator.");
  }
  return {
    username: data.username || user.email,
    role: data.role,
    requestedRole: data.requested_role,
    authProvider: "supabase",
    userId: user.id,
  };
}

export default function EntryGate({ onEnter, authError = "" }) {
  const [step, setStep] = useState("login");
  const [authMode, setAuthMode] = useState("login");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [selectedRole, setSelectedRole] = useState("homeowner");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const cloudAuth = Boolean(supabase);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setNotice("");

    if (
      (cloudAuth ? !email.trim() : !username.trim()) ||
      (cloudAuth && authMode === "signup" && !displayName.trim()) ||
      !password
    ) {
      setError(
        cloudAuth
          ? authMode === "signup"
            ? "Enter a username, email address, and password."
            : "Enter your email address and password."
          : "Enter both a username and password to continue."
      );
      return;
    }

    if (!cloudAuth) {
      setPassword("");
      setStep("role");
      return;
    }

    setBusy(true);
    try {
      if (authMode === "signup") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              username: displayName.trim(),
              requested_role: selectedRole,
            },
          },
        });
        if (signUpError) throw signUpError;
        if (!data.session || !data.user) {
          setNotice("Account created. Check your email to confirm your address, then sign in.");
          setAuthMode("login");
          setPassword("");
          return;
        }

        const sessionUser = await loadProfile(data.user);
        onEnter(sessionUser);
        return;
      }

      const { data, error: signInError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
      if (signInError) throw signInError;
      if (!data.user) throw new Error("Sign-in succeeded without a user profile.");
      onEnter(await loadProfile(data.user));
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Authentication failed. Please try again."
      );
    } finally {
      setBusy(false);
    }
  }

  function handlePrototypeEnter() {
    if (!selectedRole) {
      setError("Choose the role that best describes you.");
      return;
    }
    onEnter({ username: username.trim(), role: selectedRole });
  }

  return (
    <section className="entry-gate">
      {step === "login" ? (
        <div className="entry-card">
          <span className="entry-eyebrow">QSi · QS Intelligence</span>
          <h1>{cloudAuth && authMode === "signup" ? "Create your account" : "Welcome back"}</h1>
          <p className="entry-description">
            {cloudAuth
              ? "Sign in to your QSi account or create one to get started."
              : "Sign in to begin setting up your estimate."}
          </p>

          <form onSubmit={handleSubmit} className="entry-form">
            {cloudAuth && authMode === "signup" && (
              <>
                <label htmlFor="signup-username">Username</label>
                <input
                  id="signup-username"
                  type="text"
                  autoComplete="nickname"
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                  required
                />
                <label htmlFor="signup-role">Role you are requesting</label>
                <select
                  id="signup-role"
                  value={selectedRole}
                  onChange={(event) => setSelectedRole(event.target.value)}
                >
                  {ROLES.map((role) => (
                    <option key={role.id} value={role.id}>
                      {role.title}
                    </option>
                  ))}
                </select>
                <p className="prototype-notice">
                  New accounts start as Homeowner. Builder and Quantity Surveyor
                  access must be approved by an administrator.
                </p>
              </>
            )}

            <label htmlFor="login-username">
              {cloudAuth ? "Email address" : "Username"}
            </label>
            <input
              id="login-username"
              type={cloudAuth ? "email" : "text"}
              autoComplete={authMode === "signup" ? "email" : "username"}
              value={cloudAuth ? email : username}
              onChange={(event) =>
                cloudAuth
                  ? setEmail(event.target.value)
                  : setUsername(event.target.value)
              }
              required
            />

            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              autoComplete={authMode === "signup" ? "new-password" : "current-password"}
              minLength={cloudAuth && authMode === "signup" ? 8 : undefined}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />

            {!cloudAuth && (
              <p className="prototype-notice">
                Prototype sign-in only. Credentials are not verified or saved;
                this is not secure account authentication.
              </p>
            )}
            {(authError || error) && (
              <p className="entry-error" role="alert">
                {error || authError}
              </p>
            )}
            {notice && (
              <p className="prototype-notice" role="status">
                {notice}
              </p>
            )}
            <button type="submit" disabled={busy}>
              {busy
                ? "Please wait..."
                : cloudAuth && authMode === "signup"
                  ? "Create account"
                  : "Continue"}
            </button>
          </form>

          {cloudAuth && (
            <button
              type="button"
              className="entry-secondary"
              onClick={() => {
                setAuthMode(authMode === "login" ? "signup" : "login");
                setError("");
                setNotice("");
                setPassword("");
              }}
            >
              {authMode === "login" ? "Create an account" : "Back to sign in"}
            </button>
          )}
        </div>
      ) : (
        <div className="entry-role">
          <span className="entry-eyebrow">Step 2 · Choose your role</span>
          <h1>How will you use QSi?</h1>
          <p className="entry-description">
            We’ll use this to tailor the estimate experience.
          </p>

          <div className="role-options">
            {ROLES.map((role) => (
              <button
                key={role.id}
                type="button"
                className={`role-option${selectedRole === role.id ? " selected" : ""}`}
                aria-pressed={selectedRole === role.id}
                onClick={() => {
                  setSelectedRole(role.id);
                  setError("");
                }}
              >
                <strong>{role.title}</strong>
                <span>{role.description}</span>
              </button>
            ))}
          </div>

          {error && (
            <p className="entry-error" role="alert">
              {error}
            </p>
          )}
          <div className="entry-actions">
            <button
              type="button"
              className="entry-secondary"
              onClick={() => {
                setError("");
                setStep("login");
              }}
            >
              Back
            </button>
            <button type="button" onClick={handlePrototypeEnter}>
              Continue to estimator
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
