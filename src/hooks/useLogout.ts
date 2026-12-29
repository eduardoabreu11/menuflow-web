"use client";

import { useFeedback } from "@/context/FeedbackContext";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "@/context/AuthContext";

export function useLogout() {
  const feedback = useFeedback();
  const router = useRouter();
  const { signOut } = useAuth();

  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    try {
      setLoading(true);

      await signOut();

      router.replace("/admin/login");
    } catch (error) {
      console.error(error);
      feedback.error("Não foi possível confirmar a saída", "Atualize a página e verifique se você ainda está conectado.");
    } finally {
      setLoading(false);
    }
  }

  return {
    loading,
    handleLogout,
  };
}