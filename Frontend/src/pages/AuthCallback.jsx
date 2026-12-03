import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { setAuthUser, setToken } from "../slices/authSlice";
import { setUser } from "../slices/profileSlice";
import { notify } from "../utils/sileoNotifications";
import { IntervyoLoader } from "../components/Loader/Loader";

const API_URL_LOGIN = import.meta.env.VITE_BASE_URL || "http://localhost:5000";
export default function AuthCallback() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get("token");

    if (!token) {
      navigate("/login?error=missing_token");
      return;
    }

    // Store token
    localStorage.setItem("token", token);

    // Fetch user using Bearer token
    fetch(`${API_URL_LOGIN}/api/auth/me`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then(async (res) => {
        const data = await res.json();
        if (res.status === 403 && data.code === "MINIMUM_AGE_NOT_MET") {
          notify.error(data.message || "You do not meet the minimum age requirement.");
          navigate("/login", { replace: true });
          return null;
        }
        if (res.status === 403 && data.code === "AGE_CONFIRMATION_REQUIRED") {
          dispatch(setToken(token));
          localStorage.setItem("user", JSON.stringify({}));
          navigate("/register?confirmAge=1", { replace: true });
          return null;
        }
        if (!res.ok) {
          throw new Error(data.message || "Unauthorized");
        }
        return data;
      })
      .then((data) => {
        if (!data) return;
        if (!data.success || !data.user) {
          throw new Error("The account profile was not returned.");
        }

        dispatch(setToken(token));
        dispatch(setAuthUser(data.user));
        dispatch(setUser(data.user));
        localStorage.setItem("user", JSON.stringify(data.user));
        navigate(
          data.user.ageConfirmedAt || data.user.ageVerifiedAt
            ? "/dashboard"
            : "/register?confirmAge=1",
        );
      })
      .catch(() => {
        navigate("/login?error=auth_failed");
      });
  }, [dispatch, navigate]);

  return (
    <IntervyoLoader label="Completing authentication" />
  );
}
