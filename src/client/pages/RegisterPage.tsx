import { useState } from "preact/hooks";
import { useLocation } from "preact-iso";
import { register, login } from "../lib/api";

export function RegisterPage() {
  const { route } = useLocation();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    registrationCode: "",
  });
  const [error, setError] = useState("");

  async function onSubmit(e: Event) {
    e.preventDefault();
    setError("");
    try {
      await register(form);
      await login(form.email, form.password);
      route("/");
    } catch (err) {
      setError(String(err));
    }
  }

  return (
    <div class="min-h-screen flex items-center justify-center p-4">
      <form class="card bg-base-100 w-full max-w-md shadow border border-base-300" onSubmit={onSubmit}>
        <div class="card-body">
          <h1 class="card-title">Register</h1>
          {error && <div class="alert alert-error text-sm">{error}</div>}
          {(["name", "email", "password", "registrationCode"] as const).map((key) => (
            <label class="form-control" key={key}>
              <span class="label-text">{key === "registrationCode" ? "Invite code" : key}</span>
              <input
                class="input input-bordered"
                aria-label={key === "registrationCode" ? "Invite code" : key}
                type={key === "password" ? "password" : key === "email" ? "email" : "text"}
                value={form[key]}
                onInput={(e) => setForm({ ...form, [key]: (e.target as HTMLInputElement).value })}
                required
              />
            </label>
          ))}
          <button type="submit" class="btn btn-primary">Create account</button>
          <a href="/login" class="link link-primary text-sm">Already have an account?</a>
        </div>
      </form>
    </div>
  );
}
