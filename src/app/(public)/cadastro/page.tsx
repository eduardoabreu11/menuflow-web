import { redirect } from "next/navigation";

/** O cadastro real (com WhatsApp + verificação de e-mail) já existe na LP. */
export default function CadastroPage() {
  redirect("/#cadastro");
}
