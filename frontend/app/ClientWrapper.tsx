"use client";


import { useEffect } from "react";
import { AuthContextProvider } from "./context/authContext";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

export default function ClientWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  useEffect(() => {
    const onError = (event: Event) => toast.error((event as CustomEvent<string>).detail, { toastId: (event as CustomEvent<string>).detail });
    window.addEventListener("api-error", onError);
    return () => window.removeEventListener("api-error", onError);
  }, []);
  return <AuthContextProvider>{children}<ToastContainer position="bottom-right" autoClose={5000} /></AuthContextProvider>;
}
