import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { EmailCard } from "./EmailCard";
import { Email } from "@/types/email";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface EmailListProps {
  emails: Email[];
  totalCount: number;
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onViewDetails: (email: Email) => void;
}

export function EmailList({
  emails,
  totalCount: _totalCount,
  currentPage,
  totalPages,
  onPageChange,
  onViewDetails,
}: EmailListProps) {
  return (
    <div className="flex flex-col h-full">
      <ScrollArea className="flex-1 px-8">
        <div className="space-y-6 py-6">
          {emails.length === 0 ? (
            <div className="text-center text-muted-foreground py-16 text-lg">
              No emails found matching your filters.
            </div>
          ) : (
            emails.map((email) => (
              <EmailCard
                key={email.id}
                email={email}
                onViewDetails={() => onViewDetails(email)}
              />
            ))
          )}
        </div>
      </ScrollArea>

      {/* Pagination Controls */}
      <div className="border-t border-border px-8 py-6 bg-card">
        <div className="flex items-center justify-between">
          <Button
            variant="outline"
            size="default"
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage === 1}
            className="text-base py-2 px-4"
          >
            <ChevronLeft className="h-5 w-5 mr-2" />
            Previous
          </Button>

          <span className="text-base text-muted-foreground">
            Page {currentPage} of {totalPages}
          </span>

          <Button
            variant="outline"
            size="default"
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            className="text-base py-2 px-4"
          >
            Next
            <ChevronRight className="h-5 w-5 ml-2" />
          </Button>
        </div>
      </div>
    </div>
  );
}
