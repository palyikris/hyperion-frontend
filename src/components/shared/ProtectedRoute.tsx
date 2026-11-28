import { useEffect } from "react";
import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { useMeAuth } from "../../hooks/auth/useMeAuth";
import { clearUser, setUser } from "../../store/userSlice";
import i18n from "../../i18n";
import LoadingScreen from "./LoadingScreen";
import { isAxiosError } from "axios";
import { useTranslation } from "react-i18next";
import { Button } from "./Button";

const ProtectedRoute = ({ children }: { children: ReactNode }) => {
  const { data: user, isLoading, isError, error, refetch, isFetching } = useMeAuth();
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const sessionRejected = isError && isAxiosError(error) && error.response?.status === 401;

  useEffect(() => {
    if (isLoading || (isError && !sessionRejected)) return;

    if (isError || !user) {
      dispatch(clearUser());
      localStorage.removeItem("user");
      return;
    }

    dispatch(setUser(user));
    localStorage.setItem("user", JSON.stringify(user));

    const language =
      typeof user.language === "string" ? user.language.trim() : "";
    if (language && i18n.language !== language) {
      i18n.changeLanguage(language);
    }
  }, [dispatch, user, isLoading, isError, sessionRejected]);

  if (isLoading) return <LoadingScreen />;

  if (isError && !sessionRejected) {
    return (
      <div role="alert" className="min-h-screen bg-hyperion-cream px-6 pt-24 text-center text-hyperion-deep-sea">
        <p>{t("auth.sessionError", "Your session could not be checked. Please try again.")}</p>
        <Button text={t("common.retry", "Try again")} onClick={() => void refetch()} disabled={isFetching} fullWidth={false} className="mt-4" />
      </div>
    );
  }

  if (isError || !user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
