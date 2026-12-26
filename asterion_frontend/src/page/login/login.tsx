import { useState } from "react";
import { Link, useNavigate } from "react-router";
import brandSymbol from "@assets/Brand_symbol_tile.png";
import surveyPlate from "@assets/Suallocation_and_evidence.png";
import { useForm } from "react-hook-form";
import { usePost } from "@hooks/usePost";
import { Skeleton } from "@components/ui/skeleton";
import { useAuth } from "@context/AuthProvider";
import { toast } from "sonner";
import {isAxiosError} from "axios";

type LoginForm = {
  email: string;
  password: string;
};

type LoginResponse = {
  token: string;
  token_type: string;
  user: {
    id: number;
    name: string;
    email: string;
    email_verified_at: string | null;
    created_at: string;
    updated_at: string;
  };
};

export default function Login() {
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [loginError, setloginError] = useState<string | null>(null);
  
  const {  login } = useAuth();
  const navigate = useNavigate(); // Import useNavigate from react-router
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>();
  const {
    mutate: submitLogin,
    isPending,
    error,
  } = usePost<LoginForm, LoginResponse>("/api/v1/login");

  const onSubmit = (data: LoginForm) => {
    submitLogin(data, {
      onSuccess: (response) => {
        login(response.token); // Call the login function from AuthProvider to store the token
       toast.success(`Login successful, ${response.user.name}!`,{
        style: {
          borderRadius: '10px',
          background: '#57C785',
          color: '#fff',
        },
       }); // Show a success toast message
        navigate("/dashboard", { replace: true }); // Navigate to the dashboard after successful login
      },
      onError: (error) => {
        const message =
          isAxiosError(error)
            ? error.response?.data?.message ?? "Login failed"
            : error.message;
        setloginError(message);
        toast.error("Login failed", {description: loginError ?? undefined,});
      },
    });
  };

  return (
    <main className="auth-page">
      <section className="auth-story" aria-labelledby="story-title">
        <header className="brand-header">
          <Link className="brand" to="/" aria-label="Asterion Nexus home">
            <span className="brand-mark" aria-hidden="true">
              <img src={brandSymbol} alt="" />
            </span>
            <span>Asterion Nexus</span>
          </Link>
        </header>

        <div className="story-copy">
          <p className="eyebrow">
            <span>Field atlas</span>
            <span aria-hidden="true">/</span>
            <span>Plate 01</span>
          </p>
          <h1 id="story-title">
            Engineering evidence,
            <br className="desktop-break" /> from field to record.
          </h1>
          <p className="story-description">
            Find approved guidance, coordinate specialist work, and keep a
            record of what was signed in the field.
          </p>
        </div>

        <div className="atlas-frame">
          <img
            className="field-atlas"
            src={surveyPlate}
            alt="Layered topographic survey map with three marked field points"
          />
        </div>

        <ol className="story-steps" aria-label="Nexus workflow">
          <li>
            <span>01</span> Knowledge
          </li>
          <li>
            <span>02</span> Allocation
          </li>
          <li>
            <span>03</span> Evidence
          </li>
        </ol>
      </section>

      <section className="auth-panel" aria-label="Sign in">
        <header className="panel-header">
          <p className="breadcrumb">
            Asterion global <span aria-hidden="true">/</span> Identity
          </p>
          <Link className="register-link" to="/signup">
            Register <span aria-hidden="true">→</span>
          </Link>
        </header>

        <div className="signin-content">
          <p className="eyebrow panel-eyebrow">
            <span>01</span>
            <span aria-hidden="true">/</span>
            <span>Workspace access</span>
          </p>
          <h2>Sign in to Nexus</h2>
          <p className="form-intro">
            Use your work email to access your workspace.
          </p>

          <form
            className="signin-form"
            method="post"
            onSubmit={handleSubmit(onSubmit)}
          >
            <div className="form-field">
              <label htmlFor="email">Work email</label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="name@organisation.com"
                {...register("email", { required: "Enter your work email." })}
              />
              {errors.email && (
                <p role="alert" className="form-error text-red-500 ">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="password">Password</label>
              <div className="password-input">
                <input
                  id="password"
                  type={passwordVisible ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  {...register("password", {
                    required: "Enter your password.",
                  })}
                />
                {errors.password && (
                  <p role="alert" className="form-error text-red-500 ">
                    {errors.password.message}
                  </p>
                )}
                <button
                  className="password-toggle"
                  type="button"
                  aria-label={
                    passwordVisible ? "Hide password" : "Show password"
                  }
                  aria-pressed={passwordVisible}
                  onClick={() => setPasswordVisible((visible) => !visible)}
                >
                  {passwordVisible ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <div className="forgot-row">
              <a href="mailto:admin@asterionnexus.com?subject=Password%20reset">
                Forgot password?
              </a>
            </div>
            <button
              className="signin-button"
              type="submit"
              disabled={isPending}
              aria-busy={isPending}
            >
              {isPending ? (
                <span
                  className="signin-loading"
                  role="status"
                  aria-label="Signing in"
                >
                  <Skeleton className="signin-skeleton" />
                </span>
              ) : (
                <>
                  <span>Sign in</span>
                  <span aria-hidden="true">→</span>
                </>
              )}
            </button>
           
          </form>

          <p className="invitation">
            Have an invitation? <Link to="/signup">Create an account</Link>
          </p>
        </div>

        <footer className="panel-footer">
          <span>Need help with access?</span>
          <a href="mailto:admin@asterionnexus.com">
            Contact your administrator
          </a>
        </footer>
      </section>
    </main>
  );
}
