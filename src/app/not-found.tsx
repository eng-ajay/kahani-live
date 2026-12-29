import { LostPage } from "@/components/lost-page";

export default function NotFound() {
  return (
    <LostPage
      sign={["चुकीचा फलाट", "Wrong platform"]}
      title="No train stops here"
      text="This page does not exist. The last local still leaves from the front page."
    />
  );
}
