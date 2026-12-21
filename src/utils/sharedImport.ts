import { AgonStorageService } from '../services/storage';

export interface SharedImportPayload {
  name: string;
  content: string;
}

export interface SharedImportOutcome {
  ok: boolean;
  title: string;
  message: string;
}

const SHARE_CACHE_NAME = 'agon-shared-import';
const SHARE_CACHE_KEY = '/__agon_pending_import__';

export function processSharedImportPayload(payload: SharedImportPayload): SharedImportOutcome {
  const name = (payload.name || '').toLowerCase();
  const content = payload.content || '';
  const trimmed = content.trim();
  const isCsv = name.endsWith('.csv') || (!trimmed.startsWith('{') && !trimmed.startsWith('['));

  if (isCsv) {
    const result = AgonStorageService.importDataCSV(content);
    if (result.ok) {
      const formatLabel = result.format === 'hevy' ? 'Hevy' : 'Agon';
      const extras: string[] = [];
      if (result.createdRoutineDays && result.createdRoutineDays > 0) {
        extras.push(
          `${result.createdRoutineDays} ${result.createdRoutineDays === 1 ? 'dia de rotina criado' : 'dias de rotina criados'}`
        );
      }
      if (result.addedExercisesCount && result.addedExercisesCount > 0) {
        extras.push(
          `${result.addedExercisesCount} ${result.addedExercisesCount === 1 ? 'exercício adicionado' : 'exercícios adicionados'}`
        );
      }
      if (result.currentStreakDays && result.currentStreakDays > 0 && result.importedCount > 0) {
        extras.push(`Sequência: ${result.currentStreakDays} ${result.currentStreakDays === 1 ? 'dia' : 'dias'}`);
      }
      const suffix = extras.length > 0 ? ` • ${extras.join(' • ')}.` : '.';

      return {
        ok: true,
        title: result.emptyFile ? 'Planilha sem treinos' : 'Dados importados',
        message: result.emptyFile
          ? `A planilha (${formatLabel}) foi reconhecida, mas ainda não possui nenhum treino registrado.`
          : result.importedCount > 0
            ? `${result.importedCount} ${result.importedCount === 1 ? 'sessão importada' : 'sessões importadas'} da planilha (${formatLabel})${suffix}`
            : 'Todas as sessões da planilha já estavam registradas no seu histórico.'
      };
    }
    return {
      ok: false,
      title: 'Planilha inválida',
      message: 'Não foi possível importar este arquivo. Use uma planilha CSV do Hevy ou do Agon.'
    };
  }

  const ok = AgonStorageService.importDataJSON(content);
  return ok
    ? {
        ok: true,
        title: 'Dados restaurados',
        message: 'Suas rotinas, histórico e registros foram importados com sucesso.'
      }
    : {
        ok: false,
        title: 'Arquivo inválido',
        message: 'Não foi possível ler o arquivo compartilhado.'
      };
}

export async function consumePendingSharedImport(): Promise<SharedImportPayload | null> {
  if (typeof window === 'undefined') return null;

  const win = window as unknown as { __AGON_PENDING_IMPORT__?: SharedImportPayload };
  if (win.__AGON_PENDING_IMPORT__) {
    const payload = win.__AGON_PENDING_IMPORT__;
    delete win.__AGON_PENDING_IMPORT__;
    return payload;
  }

  if (typeof caches !== 'undefined') {
    try {
      const cache = await caches.open(SHARE_CACHE_NAME);
      const res = await cache.match(SHARE_CACHE_KEY);
      if (res) {
        const payload = (await res.json()) as SharedImportPayload;
        await cache.delete(SHARE_CACHE_KEY);
        return payload;
      }
    } catch {
      // Ignore when Cache API is unavailable
    }
  }

  return null;
}
