
import LoginForm from "@/components/LoginForm";
import '@/app/learning.css';

export const metadata = {
  title: "Masuk atau daftar | RWikiStat",
  description:
    "Rwikistat Learning App for Data Science, under licensed by RWikiStat Team.",
};

export default function login() {
  return (
    <>
      <LoginForm />
    </>
  );
}
