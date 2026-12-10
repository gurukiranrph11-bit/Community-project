import { KisanBhavWorkspace } from "@/components/KisanBhavWorkspace";
import { loadMandiDataFromCsv } from "@/lib/csv-loader";

export default function Home() {
  const initialRows = loadMandiDataFromCsv();
  return <KisanBhavWorkspace initialRows={initialRows} />;
}
