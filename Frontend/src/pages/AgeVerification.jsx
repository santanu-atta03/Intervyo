import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import SEO from "../components/shared/SEO";
import { apiConnector } from "../services/apiConnector";
import { authEndpoints } from "../services/apis";
import { setAuthUser } from "../slices/authSlice";
import { setUser } from "../slices/profileSlice";

export default function AgeVerification() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [minimumAge, setMinimumAge] = useState(null);
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    apiConnector("GET", authEndpoints.AGE_POLICY_API)
      .then(({ data }) => {
        if (!data.success) {
          throw new Error(data.message || "Age policy is unavailable.");
        }
        if (active) setMinimumAge(data.minimumAge);
      })
      .catch((policyError) => {
        console.error("Age policy load failed:", policyError);
        if (active) {
          setError("Age verification is temporarily unavailable. Please try again later.");
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!dateOfBirth || loading) return;

    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login", { replace: true });
      return;
    }

    setLoading(true);
    setError("");

    try {
      const { data } = await apiConnector(
        "POST",
        authEndpoints.AGE_VERIFICATION_API,
        { dateOfBirth },
        { Authorization: `Bearer ${token}` },
      );
      if (!data.success || !data.ageVerifiedAt) {
        throw new Error(data.message || "Age verification failed.");
      }

      const user = JSON.parse(localStorage.getItem("user") || "{}");
      const updatedUser = { ...user, ageVerifiedAt: data.ageVerifiedAt };
      localStorage.setItem("user", JSON.stringify(updatedUser));
      dispatch(setAuthUser(updatedUser));
      dispatch(setUser(updatedUser));
      navigate("/dashboard", { replace: true });
    } catch (verificationError) {
      console.error("Age verification failed:", verificationError);
      setError(
        verificationError.response?.data?.message ||
          verificationError.message ||
          "Could not verify your age. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0A0D12] px-4 py-10 text-white">
      <SEO
        title="Age verification | Intervyo"
        description="Verify your age to access Intervyo."
      />
      <section className="w-full max-w-md rounded-xl border border-[#414141] bg-[#202020] p-6 shadow-2xl sm:p-8">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#555] bg-white/[0.05]">
          <ShieldCheck className="h-5 w-5 text-[#D1F48C]" />
        </div>
        <h1 className="mt-5 text-center font-heading text-3xl font-bold">
          Confirm your age
        </h1>
        <p className="mt-3 text-center text-sm leading-relaxed text-[#aaa]">
          Enter your date of birth to verify that you meet Intervyo&apos;s
          minimum age requirement.
          {minimumAge && ` You must be at least ${minimumAge}.`}
        </p>

        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <label
            htmlFor="age-verification-date-of-birth"
            className="block text-sm font-medium"
          >
            Date of birth
          </label>
          <input
            id="age-verification-date-of-birth"
            type="date"
            value={dateOfBirth}
            max={new Date().toISOString().slice(0, 10)}
            onChange={(event) => {
              setDateOfBirth(event.target.value);
              setError("");
            }}
            required
            className="h-11 w-full rounded-md border border-[#414141] bg-[#292929] px-3 text-sm text-white outline-none focus:border-[#D1F48C]"
          />
          {error && (
            <p className="text-sm text-red-300" role="alert">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={loading || minimumAge === null}
            className="flex h-11 w-full items-center justify-center rounded-full bg-[#e6e6e6] text-sm font-semibold text-[#111] transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Verifying..." : "Confirm and continue"}
          </button>
        </form>

        <p className="mt-4 text-center text-xs leading-relaxed text-[#888]">
          We securely use your date of birth to verify eligibility and do not
          display it on your profile.
        </p>
      </section>
    </main>
  );
}
