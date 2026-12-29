import { Button } from "@/components/ui/button";

export const WEEKDAYS = [
  { value: 0, label: "Domingo", short: "Dom" },
  { value: 1, label: "Segunda-feira", short: "Seg" },
  { value: 2, label: "Terça-feira", short: "Ter" },
  { value: 3, label: "Quarta-feira", short: "Qua" },
  { value: 4, label: "Quinta-feira", short: "Qui" },
  { value: 5, label: "Sexta-feira", short: "Sex" },
  { value: 6, label: "Sábado", short: "Sáb" },
];

export const ALL_WEEKDAYS = [0, 1, 2, 3, 4, 5, 6];

type WeekdayPickerProps = {
  value: number[];
  onChange: (days: number[]) => void;
  disabled?: boolean;
  description: string;
};

export default function WeekdayPicker({ value, onChange, disabled, description }: WeekdayPickerProps) {
  function toggle(day: number) {
    onChange(value.includes(day)
      ? value.filter((item) => item !== day)
      : [...value, day].sort((a, b) => a - b));
  }

  return (
    <fieldset className="sv-weekdays min-w-0 space-y-3" disabled={disabled}>
      <legend className="font-medium">Dias disponíveis <span className="text-sv-danger-text">*</span></legend>
      <p className="text-muted-foreground">{description}</p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" onClick={() => onChange([...ALL_WEEKDAYS])}>Todos os dias</Button>
        <Button type="button" variant="outline" onClick={() => onChange([1, 2, 3, 4, 5])}>Segunda a sexta</Button>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {WEEKDAYS.map((day) => {
          const selected = value.includes(day.value);
          return (
            <Button key={day.value} type="button" aria-label={day.label} aria-pressed={selected}
              variant={selected ? "default" : "outline"} className="min-w-0 px-1"
              onClick={() => toggle(day.value)}>
              {day.short}
            </Button>
          );
        })}
      </div>
      <p className="sv-caption" aria-live="polite">
        {value.length === 0 ? "Selecione pelo menos um dia." : value.length === 1 ? "1 dia selecionado" : `${value.length} dias selecionados`}
      </p>
    </fieldset>
  );
}
