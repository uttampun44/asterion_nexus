import { useState } from "react";
import { Link } from "react-router";
import { useForm } from "react-hook-form";
import brandSymbol from "@assets/Brand_symbol_tile.png";
import surveyPlate from "@assets/Suallocation_and_evidence.png";
import { toast } from "sonner";
import { usePost } from "@hooks/usePost";
import {useNavigate} from "react-router";

type SignupForm = {
  name: string;
  email: string;
  password: string;
  confirm_password: string;
};

type SignupResponse = {
  id: number;
  name: string;
  email: string;
  email_verified_at: string | null;
  created_at: string;
  updated_at: string;
};

export default function Signup() {
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [confirmPasswordVisible, setConfirmPasswordVisible] = useState(false);
  const navigate = useNavigate();

  const { mutate: submitSignup, isPending } = usePost<SignupForm, SignupResponse>("/api/v1/user");
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignupForm>();

  const onSubmit = (data: SignupForm) => {

    submitSignup(data, {
      onSuccess: (response) => {
        toast.success(`Account created for ${response.name}.`);
        navigate("/");
      },
      onError: (error) => {
        toast.error("Account creation failed", { description: error.message });
      }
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

      <section className="auth-panel" aria-label="Create an account">
        <header className="panel-header">
          <p className="breadcrumb">
            Asterion global <span aria-hidden="true">/</span> Identity
          </p>
          <Link className="register-link" to="/">
            Sign in <span aria-hidden="true">→</span>
          </Link>
        </header>

        <div className="signin-content">
          <p className="eyebrow panel-eyebrow">
            <span>02</span>
            <span aria-hidden="true">/</span>
            <span>Activate access</span>
          </p>
          <h2>Create your account</h2>
          <p className="form-intro">
            Use the work email linked to your invitation.
          </p>

          <form
            className="signin-form"
            method="post"
            onSubmit={handleSubmit(onSubmit)}
          >
            <div className="form-field">
              <label htmlFor="signup-name">Full name</label>
              <input
                id="signup-name"
                type="text"
                autoComplete="name"
                placeholder="e.g. Sam Rivera"
                {...register("name", {
                  required: "Enter your full name.",
                  validate: (value) =>
                    value.trim().length > 0 || "Enter your full name.",
                })}
              />
              {errors.name && (
                <p className="text-sm text-red-600" role="alert">
                  {errors.name.message}
                </p>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="signup-email">Email</label>
              <input
                id="signup-email"
                type="email"
                autoComplete="email"
                placeholder="name@organisation.com"
                {...register("email", {
                  required: "Enter your work email.",
                  pattern: {
                    value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                    message: "Enter a valid email address.",
                  },
                })}
              />
              {errors.email && (
                <p className="text-sm text-red-600" role="alert">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="signup-password">Password</label>
              <div className="password-input">
                <input
                  id="signup-password"
                  type={passwordVisible ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Create a password"
                  {...register("password", {
                    required: "Create a password.",
                    minLength: {
                      value: 6,
                      message: "Use at least 6 characters.",
                    },
                    deps: ["confirm_password"],
                  })}
                />
                <button
                  className="password-toggle"
                  type="button"
                  aria-label={passwordVisible ? "Hide password" : "Show password"}
                  aria-pressed={passwordVisible}
                  onClick={() => setPasswordVisible((visible) => !visible)}
                >
                  {passwordVisible ? "Hide" : "Show"}
                </button>
              </div>
              {errors.password && (
                <p className="text-sm text-red-600" role="alert">
                  {errors.password.message}
                </p>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="confirm-password">Confirm Password</label>
              <div className="password-input">
                <input
                  id="confirm-password"
                  type={confirmPasswordVisible ? "text" : "password"}
                  placeholder="Confirm your password"
                  autoComplete="new-password"
                  {...register("confirm_password", {
                    required: "Confirm your password.",
                    validate: (value, values) =>
                      value === values.password || "Passwords do not match.",
                  })}
                />
                <button
                  className="password-toggle"
                  type="button"
                  aria-label={confirmPasswordVisible ? "Hide password" : "Show password"}
                  aria-pressed={confirmPasswordVisible}
                  onClick={() => setConfirmPasswordVisible((visible) => !visible)}
                >
                  {confirmPasswordVisible ? "Hide" : "Show"}
                </button>
              </div>
              {errors.confirm_password && (
                <p className="text-sm text-red-600" role="alert">
                  {errors.confirm_password.message}
                </p>
              )}
            </div>

            <div className="rounded-md bg-[#e8f0e7] px-3 py-2 text-sm text-[#55746b]">
              <p className="m-0 font-semibold text-[#236357]">
                Project access is assigned separately
              </p>
              <p className="mb-0 mt-1">
                Creating an account does not grant a role or access to project
                resources.
              </p>
            </div>

            <button className="signin-button" type="submit" disabled={isPending}>
              <span>{isPending ? "Creating account..." : "Create account"}</span>
              <span aria-hidden="true">→</span>
            </button>
          </form>

          <p className="invitation">
            Already registered? <Link to="/">Sign in</Link>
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
