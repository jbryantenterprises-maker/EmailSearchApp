import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Download } from "lucide-react";
import { NatureOption, EconOption, JelOption } from "@/types/filters";

interface SidebarProps {
  filters: {
    nature: NatureOption;
    economicsRelated: EconOption;
    jelCategory: JelOption;
    startDate: string | null;
    endDate: string | null;
  };
  onFilterChange: (key: string, value: string) => void;
  onExport: () => void;
}

export function Sidebar({
  filters,
  onFilterChange,
  onExport,
}: SidebarProps) {
  return (
    <aside className="w-96 bg-card border-r border-border flex flex-col h-full">
      <div className="p-8 flex-1 overflow-auto">
        <h2 className="text-2xl font-bold mb-8">Filters</h2>

        {/* Nature Filter */}
        <div className="mb-8">
          <Label htmlFor="nature" className="font-bold mb-3 block text-lg">
            Nature:
          </Label>
          <Select
            id="nature"
            value={filters.nature}
            onChange={(e) => onFilterChange("nature", e.target.value)}
            className="text-base py-2"
          >
            <option value="All">All</option>
            <option value="Personal">Personal</option>
            <option value="Business / Professional">Business / Professional</option>
            <option value="JEL">JEL</option>
          </Select>
        </div>

        {/* Economics Filter */}
        <div className="mb-8">
          <Label htmlFor="econ" className="font-bold mb-3 block text-lg">
            Economics Related:
          </Label>
          <Select
            id="econ"
            value={filters.economicsRelated}
            onChange={(e) => onFilterChange("economicsRelated", e.target.value)}
            className="text-base py-2"
          >
            <option value="All">All</option>
            <option value="True">True</option>
            <option value="False">False</option>
          </Select>
        </div>

        {/* JEL Category Filter */}
        <div className="mb-8">
          <Label htmlFor="jel" className="font-bold mb-3 block text-lg">
            JEL Category:
          </Label>
          <Select
            id="jel"
            value={filters.jelCategory}
            onChange={(e) => onFilterChange("jelCategory", e.target.value)}
            className="text-base py-2"
          >
            <option value="All">All</option>
            <option value="Multi">Multi</option>
            <option value="A">A</option>
            <option value="B">B</option>
            <option value="C">C</option>
            <option value="D">D</option>
            <option value="E">E</option>
            <option value="F">F</option>
            <option value="G">G</option>
            <option value="H">H</option>
            <option value="I">I</option>
            <option value="J">J</option>
            <option value="K">K</option>
            <option value="L">L</option>
            <option value="M">M</option>
            <option value="N">N</option>
            <option value="O">O</option>
            <option value="P">P</option>
            <option value="Q">Q</option>
            <option value="R">R</option>
            <option value="S">S</option>
            <option value="T">T</option>
            <option value="U">U</option>
            <option value="V">V</option>
            <option value="W">W</option>
            <option value="X">X</option>
            <option value="Y">Y</option>
            <option value="Z">Z</option>
          </Select>
        </div>

        {/* Date Range Filter */}
        <div className="mb-8">
          <Label className="font-bold mb-3 block text-lg">Date Range:</Label>
          <div className="space-y-3">
            <Input
              type="date"
              value={filters.startDate || ""}
              onChange={(e) => onFilterChange("startDate", e.target.value)}
              placeholder="Start Date (YYYY-MM-DD)"
              className="text-base py-2"
            />
            <Input
              type="date"
              value={filters.endDate || ""}
              onChange={(e) => onFilterChange("endDate", e.target.value)}
              placeholder="End Date (YYYY-MM-DD)"
              className="text-base py-2"
            />
          </div>
        </div>

        <Separator className="my-8" />

        {/* Export Button */}
        <Button onClick={onExport} className="w-full py-3 text-base">
          <Download className="mr-2 h-5 w-5" />
          Export to CSV
        </Button>
      </div>
    </aside>
  );
}
