import { AuthEntryGuard } from "@/components/AuthEntryGuard";
import { loadMandiDataFromCsv } from "@/lib/csv-loader";

export default function Home() {
  const initialRows = loadMandiDataFromCsv();
  return <AuthEntryGuard initialRows={initialRows} />;
}
