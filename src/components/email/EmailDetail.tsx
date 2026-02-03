import { useState, useEffect } from "react";
import {
  Dialog,
  DialogHeader,
  DialogTitle,
  DialogContent,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Email } from "@/types/email";
import { formatJelCodes } from "@/lib/utils/jsonUtils";
import { formatDisplayDate } from "@/lib/utils/dateUtils";
import { Trash2 } from "lucide-react";

interface EmailDetailProps {
  email: Email | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (id: number, nature: string, jelCodes: string) => void;
  onDelete: (id: number) => void;
  isSaving: boolean;
  isDeleting: boolean;
}

export function EmailDetail({
  email,
  open,
  onOpenChange,
  onSave,
  onDelete,
  isSaving,
  isDeleting,
}: EmailDetailProps) {
  const [nature, setNature] = useState<string>("");
  const [jelCodes, setJelCodes] = useState<string>("");

  useEffect(() => {
    if (email) {
      setNature(email.nature);
      setJelCodes(formatJelCodes(email.economics_category));
    }
  }, [email]);

  if (!email) return null;

  const handleSave = () => {
    onSave(email.id, nature, jelCodes);
    onOpenChange(false);
  };

  const handleDelete = () => {
    if (confirm("Are you sure you want to delete this email?")) {
      onDelete(email.id);
      onOpenChange(false);
    }
  };

  const headers = email.headers || {};
  const rationale = email.rationale || {};

  return (
    <Dialog open={open} onOpenChange={onOpenChange} maxWidth="max-w-[110rem]">
      <DialogHeader>
        <DialogTitle className="text-2xl">Email Details</DialogTitle>
      </DialogHeader>

      <DialogContent className="max-h-[90vh]">
        <ScrollArea className="max-h-[75vh]">
          <div className="space-y-6 pr-4">
            {/* Header Info */}
            <div className="space-y-3">
              <div>
                <Label className="text-muted-foreground text-base">From:</Label>
                <p className="text-base">
                  {typeof headers.from === "string"
                    ? headers.from
                    : JSON.stringify(headers.from)}
                </p>
              </div>
              <div>
                <Label className="text-muted-foreground text-base">To:</Label>
                <p className="text-base">
                  {Array.isArray(headers.to)
                    ? headers.to.join(", ")
                    : JSON.stringify(headers.to)}
                </p>
              </div>
              <div>
                <Label className="text-muted-foreground text-base">Date:</Label>
                <p className="text-base">{formatDisplayDate(email.parsed_date)}</p>
              </div>
              <div>
                <Label className="text-muted-foreground text-base">Subject:</Label>
                <p className="text-base font-medium">{email.email_id}</p>
              </div>
            </div>

            <Separator />

            {/* Email Body */}
            <div>
              <Label className="font-bold mb-3 block text-lg">Email Body:</Label>
              <div className="bg-muted rounded-md p-5 text-base whitespace-pre-wrap overflow-auto">
                {email.email_content}
              </div>
            </div>

            <Separator />

            {/* Justification */}
            <div>
              <Label className="font-bold mb-3 block text-lg">Justification:</Label>
              <pre className="bg-muted rounded-md p-4 text-sm overflow-auto">
                {JSON.stringify(rationale, null, 2)}
              </pre>
            </div>

            <Separator />

            {/* Inline Editing */}
            <div className="space-y-5">
              <div>
                <Label htmlFor="edit-nature" className="font-bold text-base">
                  Nature:
                </Label>
                <Select
                  id="edit-nature"
                  value={nature}
                  onChange={(e) => setNature(e.target.value)}
                  className="mt-2 text-base py-2"
                >
                  <option value="Personal">Personal</option>
                  <option value="Business / Professional">
                    Business / Professional
                  </option>
                  <option value="JEL">JEL</option>
                </Select>
              </div>

              <div>
                <Label htmlFor="edit-jel" className="font-bold text-base">
                  JEL Codes (comma-separated):
                </Label>
                <Input
                  id="edit-jel"
                  value={jelCodes}
                  onChange={(e) => setJelCodes(e.target.value)}
                  placeholder="e.g., F, M, R"
                  className="mt-2 text-base py-2"
                />
              </div>
            </div>
          </div>
        </ScrollArea>
      </DialogContent>

      <DialogFooter>
        <Button
          variant="destructive"
          onClick={handleDelete}
          disabled={isDeleting}
          className="text-base py-2 px-4"
        >
          <Trash2 className="h-5 w-5 mr-2" />
          Delete
        </Button>
        <Button variant="outline" onClick={() => onOpenChange(false)} className="text-base py-2 px-4">
          Cancel
        </Button>
        <Button onClick={handleSave} disabled={isSaving} className="text-base py-2 px-4">
          Save & Resort
        </Button>
      </DialogFooter>
    </Dialog>
  );
}
