import type { Language } from '../types/air';
import { en, type TranslationDict } from './en';
import { hi } from './hi';

export function getTranslations(language: Language): TranslationDict {
  return language === 'hi' ? hi : en;
}
