import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Email } from "@/types/email";
import { formatJelCodes } from "@/lib/utils/jsonUtils";
import { formatDisplayDate as formatDate } from "@/lib/utils/dateUtils";

interface EmailCardProps {
  email: Email;
  onViewDetails: () => void;
}

export function EmailCard({ email, onViewDetails }: EmailCardProps) {
  const jelText = formatJelCodes(email.economics_category);
  const dateStr = formatDate(email.parsed_date);

  return (
    <Card className="hover:bg-accent/50 transition-colors">
      <CardContent className="p-6">
        <h3 className="font-semibold text-xl mb-3 line-clamp-2">
          {email.email_id}
        </h3>
        <div className="text-base text-muted-foreground mb-4 space-y-2">
          <div>
            <span className="font-medium">Nature:</span> {email.nature}
          </div>
          <div>
            <span className="font-medium">Econ:</span>{" "}
            {email.economics_related ? "True" : "False"}
            <span className="mx-2">|</span>
            <span className="font-medium">Conf:</span>{" "}
            {email.confidence.toFixed(2)}
          </div>
          {jelText !== "None" && (
            <div>
              <span className="font-medium">JEL:</span> {jelText}
            </div>
          )}
          <div>
            <span className="font-medium">Date:</span> {dateStr}
          </div>
        </div>
        <Button size="default" onClick={onViewDetails} className="text-base py-2 px-4">
          View Details
        </Button>
      </CardContent>
    </Card>
  );
}
