import { Mic, MicOff } from 'lucide-react';
import { useVoiceDictation } from '@/hooks/useVoiceDictation';
import { cn } from '@/lib/format';

interface VoiceMicButtonProps {
  onTranscript: (spokenText: string) => void;
  compact?: boolean;
}

export function VoiceMicButton({ onTranscript, compact }: VoiceMicButtonProps) {
  const { isSupported, isListening, interimText, error, toggle } =
    useVoiceDictation(onTranscript);

  return (
    <div className="inline-flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={toggle}
        disabled={!isSupported}
        title={
          !isSupported
            ? 'Dictado por voz disponible en Chrome / Edge'
            : isListening
              ? 'Detener dictado por voz'
              : 'Dictar nota por voz'
        }
        className={cn(
          'inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-600 transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed',
          isListening
            ? 'border-danger bg-danger-soft text-danger animate-pulse'
            : 'border-border-strong bg-surface text-ink hover:border-accent hover:text-accent'
        )}
      >
        {isListening ? (
          <>
            <MicOff className="h-3.5 w-3.5" />
            <span>{compact ? 'Detener' : 'Escuchando... (Detener)'}</span>
          </>
        ) : (
          <>
            <Mic className="h-3.5 w-3.5 text-accent" />
            <span>{compact ? 'Dictar' : 'Dictar por voz'}</span>
          </>
        )}
      </button>

      {interimText && (
        <span className="text-[11px] italic text-accent max-w-[260px] truncate">
          “{interimText}...”
        </span>
      )}
      {error && <span className="text-[11px] text-danger">{error}</span>}
    </div>
  );
}
