import { useState } from "preact/hooks";
import { useLocation } from "preact-iso";
import { login } from "../lib/api";

export function LoginPage() {
  const { route } = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function onSubmit(e: Event) {
    e.preventDefault();
    setError("");
    try {
      await login(email, password);
      route("/");
    } catch (err) {
      setError(String(err));
    }
  }

  return (
    <div class="min-h-screen flex items-center justify-center p-4">
      <form class="card bg-base-100 w-full max-w-md shadow border border-base-300" onSubmit={onSubmit}>
        <div class="card-body">
          <h1 class="card-title">Sign in</h1>
          {error && <div class="alert alert-error text-sm">{error}</div>}
          <label class="form-control">
            <span class="label-text">Email</span>
            <input class="input input-bordered" type="email" value={email} onInput={(e) => setEmail((e.target as HTMLInputElement).value)} required />
          </label>
          <label class="form-control">
            <span class="label-text">Password</span>
            <input class="input input-bordered" type="password" value={password} onInput={(e) => setPassword((e.target as HTMLInputElement).value)} required />
          </label>
          <button type="submit" class="btn btn-primary">Login</button>
          <a href="/register" class="link link-primary text-sm">Create account</a>
        </div>
      </form>
    </div>
  );
}
