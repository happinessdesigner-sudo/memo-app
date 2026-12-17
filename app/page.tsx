import { HomeView } from "./components/HomeView";
import { sampleMemos, sampleSummary } from "./lib/memos";

export default function Home() {
  return (
    <HomeView
      memos={sampleMemos}
      dateLine={sampleSummary.dateLine}
      totalCount={sampleSummary.totalCount}
    />
  );
}
