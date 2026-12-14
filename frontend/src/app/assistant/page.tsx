import { examplePosts } from "@/lib/example-posts";
import { AssistantScreen } from "@/components/board/assistant-screen";
export default function AssistantPage() {
  return <AssistantScreen examplePosts={examplePosts} />;
}
