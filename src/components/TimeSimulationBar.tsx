import React, { useState } from 'react';
import { CalendarClock, FastForward, RotateCcw } from 'lucide-react';
import { formatDateTimeBr } from '../utils/dateFormat';

interface TimeSimulationBarProps {
  simulatedNowIso: string;
  simulatedDaysOffset: number;
  onAdvanceTime: (delta: { days?: number; hours?: number }) => void;
  onResetSimulation: () => void;
}

export const TimeSimulationBar: React.FC<TimeSimulationBarProps> = ({
  simulatedNowIso,
  simulatedDaysOffset,
  onAdvanceTime,
  onResetSimulation,
}) => {
  const [customDays, setCustomDays] = useState('3');

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(customDays, 10);
    if (!Number.isNaN(parsed) && parsed > 0 && parsed <= 365) {
      onAdvanceTime({ days: parsed });
    }
  };

  return (
    <section
      aria-label="Simulação Temporal do Protótipo"
      className="bg-white border border-slate-200 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-4"
    >
      <div className="flex items-center gap-3 min-w-0">
        <CalendarClock className="h-4 w-4 text-sky-800 shrink-0" />
        <div className="text-xs text-slate-700">
          <span className="font-medium text-slate-900">Relógio Simulado:</span>{' '}
          <span className="font-mono font-semibold text-slate-900 tabular-nums">
            {formatDateTimeBr(simulatedNowIso)}
          </span>
          <span className="text-slate-400 mx-1.5" aria-hidden="true">
            ·
          </span>
          <span className="font-mono text-slate-600 tabular-nums">
            +{simulatedDaysOffset.toFixed(1).replace(/\.0$/, '')} dias desde o início
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onAdvanceTime({ hours: 4 })}
          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          title="Avança 4 horas para demonstrar expiração de sessão JIT"
        >
          +4 horas (JIT)
        </button>

        <button
          type="button"
          onClick={() => onAdvanceTime({ days: 1 })}
          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          +1 dia
        </button>

        <button
          type="button"
          onClick={() => onAdvanceTime({ days: 7 })}
          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          +7 dias
        </button>

        <form onSubmit={handleCustomSubmit} className="flex items-center gap-1.5">
          <input
            type="number"
            min={1}
            max={365}
            aria-label="Dias para simular"
            value={customDays}
            onChange={(e) => setCustomDays(e.target.value)}
            className="w-16 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 tabular-nums focus:border-sky-800 focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <FastForward className="h-3.5 w-3.5" />
            Simular passagem do tempo (+N dias)
          </button>
        </form>

        <button
          type="button"
          onClick={onResetSimulation}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          title="Restaura os dados iniciais fictícios"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reiniciar
        </button>
      </div>
    </section>
  );
};
