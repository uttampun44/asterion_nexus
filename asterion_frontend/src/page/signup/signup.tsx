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
    <main className="grid min-h-screen min-h-[100svh] grid-cols-[minmax(0,0.94fr)_minmax(0,1.06fr)] min-[1500px]:grid-cols-2 max-[760px]:grid-cols-1">
      <section
        className="flex min-w-0 flex-col bg-[#0e3034] px-[clamp(24px,3.6vw,60px)] pb-7 pt-[clamp(24px,3.55vw,56px)] text-[#f4f4e9] max-[760px]:px-[clamp(22px,6vw,48px)] max-[760px]:pb-[22px] max-[760px]:pt-6"
        aria-labelledby="story-title"
      >
        <header className="border-b border-[rgba(177,205,194,0.24)] pb-5">
          <Link
            className="inline-flex items-center gap-[11px] text-[clamp(17px,1.55vw,22px)] font-bold tracking-[-0.025em] text-inherit no-underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[#236357]"
            to="/"
            aria-label="Asterion Nexus home"
          >
            <span className="grid size-[31px] shrink-0 place-items-center overflow-hidden rounded-lg bg-[#f4aa68]">
              <img className="size-full rounded-[inherit] object-cover" src={brandSymbol} alt="" />
            </span>
            <span>Asterion Nexus</span>
          </Link>
        </header>

        <div className="mt-[clamp(48px,6vw,90px)] max-[760px]:mt-9">
          <p className="mb-[13px] mt-0 flex flex-wrap items-center gap-3 font-mono text-[11px] font-medium uppercase leading-[1.5] tracking-[0.035em] text-[#f3ac6a]">
            <span>Field atlas</span>
            <span aria-hidden="true">/</span>
            <span>Plate 01</span>
          </p>
          <h1 className="m-0 max-w-[630px] text-[clamp(30px,3.1vw,48px)] font-semibold leading-[1.12] tracking-[-0.045em] max-[760px]:text-[clamp(29px,7vw,40px)]" id="story-title">
            Engineering evidence,
            <br className="max-[760px]:hidden" /> from field to record.
          </h1>
          <p className="mb-0 mt-[13px] max-w-[510px] text-[clamp(14px,1.12vw,16px)] leading-[1.65] text-[#b6c8c0]">
            Find approved guidance, coordinate specialist work, and keep a
            record of what was signed in the field.
          </p>
        </div>

        <div className="mx-auto my-[clamp(28px,5vw,68px)] grid w-full max-w-[560px] place-items-center max-[760px]:mt-[22px] max-[760px]:mb-6 max-[760px]:max-w-[420px]">
          <img
            className="block h-auto w-full"
            src={surveyPlate}
            alt="Layered topographic survey map with three marked field points"
          />
        </div>

        <ol className="mb-0 mt-auto grid list-none grid-cols-3 gap-3 border-t border-[rgba(177,205,194,0.24)] pt-[14px] text-[clamp(11px,0.95vw,13px)] font-semibold text-[#b6c8c0] max-[760px]:mt-0" aria-label="Nexus workflow">
          <li className="min-w-0">
            <span className="mr-[5px] font-mono text-[11px] text-[#f3ac6a]">01</span> Knowledge
          </li>
          <li className="min-w-0">
            <span className="mr-[5px] font-mono text-[11px] text-[#f3ac6a]">02</span> Allocation
          </li>
          <li className="min-w-0">
            <span className="mr-[5px] font-mono text-[11px] text-[#f3ac6a]">03</span> Evidence
          </li>
        </ol>
      </section>

      <section
        className="flex min-w-0 flex-col bg-[#f9f7ef] px-[clamp(26px,4.2vw,72px)] pb-[26px] pt-[clamp(26px,3.2vw,50px)] max-[760px]:min-h-[min(680px,100svh)] max-[760px]:px-[clamp(22px,6vw,48px)] max-[760px]:pb-[22px] max-[760px]:pt-6"
        aria-label="Create an account"
      >
        <header className="flex items-center justify-between gap-4 max-[420px]:items-start max-[420px]:gap-[10px]">
          <p className="m-0 flex max-w-full flex-wrap gap-[14px] font-mono text-[10px] uppercase leading-[1.6] text-[#5e7772] max-[420px]:max-w-[70%] max-[420px]:gap-2">
            Asterion global <span aria-hidden="true">/</span> Identity
          </p>
          <Link className="whitespace-nowrap text-[13px] font-bold text-[#14594d] no-underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[#236357] max-[420px]:text-xs" to="/">
            Sign in <span aria-hidden="true">→</span>
          </Link>
        </header>

        <div className="my-auto w-full max-w-[500px] py-12 max-[760px]:py-[54px]">
          <p className="mb-2 mt-0 flex items-center gap-3 font-mono text-[10px] font-medium uppercase leading-[1.5] tracking-[0.035em] text-[#236357]">
            <span>02</span>
            <span aria-hidden="true">/</span>
            <span>Activate access</span>
          </p>
          <h2 className="m-0 text-[clamp(30px,3.1vw,42px)] font-semibold leading-[1.15] tracking-[-0.045em] text-[#173536]">Create your account</h2>
          <p className="mb-[25px] mt-[7px] text-[15px] leading-[1.55] text-[#71817a]">
            Use the work email linked to your invitation.
          </p>

          <form
            className="grid gap-[15px]"
            method="post"
            onSubmit={handleSubmit(onSubmit)}
          >
            <div className="grid gap-[7px]">
              <label className="text-[13px] font-bold text-[#324c48]" htmlFor="signup-name">Full name</label>
              <input
                className="box-border h-[46px] w-full min-w-0 rounded-[5px] border border-[#cbd6cc] bg-[#fffefa] px-[13px] text-sm text-[#173536] transition-[border-color,box-shadow] placeholder:text-[#83928b] focus-visible:border-[#1b6658] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(27,102,88,0.16)]"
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
                <p className="m-0 text-xs leading-[1.4] text-red-600" role="alert">
                  {errors.name.message}
                </p>
              )}
            </div>

            <div className="grid gap-[7px]">
              <label className="text-[13px] font-bold text-[#324c48]" htmlFor="signup-email">Email</label>
              <input
                className="box-border h-[46px] w-full min-w-0 rounded-[5px] border border-[#cbd6cc] bg-[#fffefa] px-[13px] text-sm text-[#173536] transition-[border-color,box-shadow] placeholder:text-[#83928b] focus-visible:border-[#1b6658] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(27,102,88,0.16)]"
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
                <p className="m-0 text-xs leading-[1.4] text-red-600" role="alert">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div className="grid gap-[7px]">
              <label className="text-[13px] font-bold text-[#324c48]" htmlFor="signup-password">Password</label>
              <div className="relative">
                <input
                  className="box-border h-[46px] w-full min-w-0 rounded-[5px] border border-[#cbd6cc] bg-[#fffefa] py-0 pl-[13px] pr-[70px] text-sm text-[#173536] transition-[border-color,box-shadow] placeholder:text-[#83928b] focus-visible:border-[#1b6658] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(27,102,88,0.16)]"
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
                  className="absolute right-3 top-1/2 -translate-y-1/2 border-0 bg-transparent px-0.5 py-1.5 text-xs font-bold text-[#236357] focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#236357]"
                  type="button"
                  aria-label={passwordVisible ? "Hide password" : "Show password"}
                  aria-pressed={passwordVisible}
                  onClick={() => setPasswordVisible((visible) => !visible)}
                >
                  {passwordVisible ? "Hide" : "Show"}
                </button>
              </div>
              {errors.password && (
                <p className="m-0 text-xs leading-[1.4] text-red-600" role="alert">
                  {errors.password.message}
                </p>
              )}
            </div>

            <div className="grid gap-[7px]">
              <label className="text-[13px] font-bold text-[#324c48]" htmlFor="confirm-password">Confirm Password</label>
              <div className="relative">
                <input
                  className="box-border h-[46px] w-full min-w-0 rounded-[5px] border border-[#cbd6cc] bg-[#fffefa] py-0 pl-[13px] pr-[70px] text-sm text-[#173536] transition-[border-color,box-shadow] placeholder:text-[#83928b] focus-visible:border-[#1b6658] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(27,102,88,0.16)]"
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
                  className="absolute right-3 top-1/2 -translate-y-1/2 border-0 bg-transparent px-0.5 py-1.5 text-xs font-bold text-[#236357] focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#236357]"
                  type="button"
                  aria-label={confirmPasswordVisible ? "Hide password" : "Show password"}
                  aria-pressed={confirmPasswordVisible}
                  onClick={() => setConfirmPasswordVisible((visible) => !visible)}
                >
                  {confirmPasswordVisible ? "Hide" : "Show"}
                </button>
              </div>
              {errors.confirm_password && (
                <p className="m-0 text-xs leading-[1.4] text-red-600" role="alert">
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

            <button className="mt-px flex min-h-12 items-center justify-between gap-3 rounded-[5px] border-0 bg-[#15594e] px-[15px] text-left text-sm font-bold text-[#fffefa] transition-colors hover:bg-[#10483f] focus-visible:outline-3 focus-visible:outline-offset-[3px] focus-visible:outline-[rgba(27,102,88,0.35)] disabled:cursor-wait disabled:opacity-60" type="submit" disabled={isPending}>
              <span>{isPending ? "Creating account..." : "Create account"}</span>
              <span aria-hidden="true">→</span>
            </button>
          </form>

          <p className="mt-[17px] flex flex-wrap gap-1.5 text-[13px] leading-[1.6] text-[#71817a]">
            Already registered? <Link className="font-bold text-[#14594d] no-underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[#236357]" to="/">Sign in</Link>
          </p>
        </div>

        <footer className="mt-auto flex items-center justify-between gap-4 border-t border-[#d5dbd2] pt-[14px] text-xs leading-[1.6] text-[#71817a] max-[420px]:flex-col max-[420px]:items-start max-[420px]:gap-[3px]">
          <span>Need help with access?</span>
          <a className="text-right text-xs font-bold text-[#14594d] no-underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[#236357] max-[420px]:text-left" href="mailto:admin@asterionnexus.com">
            Contact your administrator
          </a>
        </footer>
      </section>
    </main>
  );
}
