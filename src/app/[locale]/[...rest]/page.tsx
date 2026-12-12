import { notFound } from "next/navigation";

// Any unknown address under a language (for example /en/xyz) shows the translated 404 page.
export default function CatchAll() {
  notFound();
}
