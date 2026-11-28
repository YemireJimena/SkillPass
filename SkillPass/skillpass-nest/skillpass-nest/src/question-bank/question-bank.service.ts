import {
  BadGatewayException,
  GatewayTimeoutException,
  HttpException,
  Injectable,
  Logger,
  ServiceUnavailableException
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomInt } from 'crypto';

export interface BankQuestion {
  questionText: string;
  category: string;
  difficulty: string;
  correctAnswer: string;
  options: string[];
}

interface RawQuestion {
  question: string;
  category: string;
  difficulty: string;
  correct_answer: string;
  incorrect_answers: string[];
}

interface Outcome {
  rateLimited: boolean;
  responseCode?: number;
  results?: RawQuestion[];
}

const CODE_SUCCESS = 0;
const CODE_NO_RESULTS = 1;
const CODE_RATE_LIMITED = 5;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const decode = (value: string) => Buffer.from(String(value), 'base64').toString('utf8');

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = randomInt(0, i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Fetches multiple-choice questions from Open Trivia DB (https://opentdb.com),
 * decodes them (base64 avoids HTML-entity problems) and randomizes question and option order.
 */
@Injectable()
export class QuestionBankService {
  private readonly logger = new Logger(QuestionBankService.name);

  constructor(private readonly config: ConfigService) {}

  private get baseUrl() {
    return this.config.get<string>('QUESTION_BANK_BASE_URL', 'https://opentdb.com');
  }
  private get timeoutMs() {
    return Number(this.config.get('QUESTION_BANK_TIMEOUT_MS', 8000));
  }
  private get maxAttempts() {
    return Number(this.config.get('QUESTION_BANK_MAX_ATTEMPTS', 3));
  }
  private get retryDelayMs() {
    return Number(this.config.get('QUESTION_BANK_RETRY_DELAY_MS', 5200));
  }

  private buildUrl(amount: number, category?: number, difficulty?: string | null): string {
    const url = new URL('/api.php', this.baseUrl);
    url.searchParams.set('amount', String(amount));
    url.searchParams.set('type', 'multiple');
    url.searchParams.set('encode', 'base64');
    if (category) url.searchParams.set('category', String(category));
    if (difficulty) url.searchParams.set('difficulty', difficulty);
    return url.toString();
  }

  private async call(url: string): Promise<Outcome> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const response = await fetch(url, { signal: controller.signal, headers: { Accept: 'application/json' } });
      if (response.status === 429) {
        return { rateLimited: true };
      }
      if (!response.ok) {
        throw new BadGatewayException(`Question bank responded with HTTP ${response.status}`);
      }
      const body: any = await response.json();
      if (body.response_code === CODE_RATE_LIMITED) {
        return { rateLimited: true };
      }
      return {
        rateLimited: false,
        responseCode: body.response_code,
        results: Array.isArray(body.results) ? body.results : []
      };
    } catch (error: any) {
      if (error instanceof HttpException) throw error;
      if (error?.name === 'AbortError') {
        throw new GatewayTimeoutException(`Question bank did not respond within ${this.timeoutMs} ms`);
      }
      throw new BadGatewayException(`Unable to retrieve questions from the question bank: ${error?.message}`);
    } finally {
      clearTimeout(timer);
    }
  }

  private async requestWithRetry(amount: number, category?: number, difficulty?: string | null): Promise<Outcome> {
    const url = this.buildUrl(amount, category, difficulty);
    for (let attempt = 1; attempt <= this.maxAttempts; attempt += 1) {
      const outcome = await this.call(url);
      if (!outcome.rateLimited) return outcome;
      this.logger.warn(`Question bank rate limit reached (attempt ${attempt}/${this.maxAttempts})`);
      if (attempt < this.maxAttempts) await sleep(this.retryDelayMs);
    }
    throw new ServiceUnavailableException('Question bank is rate limiting requests. Please retry in a few seconds');
  }

  private normalize(raw: RawQuestion): BankQuestion {
    const correctAnswer = decode(raw.correct_answer);
    const incorrect = Array.isArray(raw.incorrect_answers) ? raw.incorrect_answers.map(decode) : [];
    return {
      questionText: decode(raw.question),
      category: decode(raw.category),
      difficulty: decode(raw.difficulty),
      correctAnswer,
      options: shuffle([correctAnswer, ...incorrect])
    };
  }

  /** Falls back to mixed difficulty when the requested difficulty has too few questions. */
  async fetchQuestions(params: { amount: number; category?: number; difficulty?: string | null }): Promise<BankQuestion[]> {
    const { amount, category, difficulty } = params;
    let outcome = await this.requestWithRetry(amount, category, difficulty);

    if (outcome.responseCode === CODE_NO_RESULTS && difficulty) {
      this.logger.warn(`Not enough "${difficulty}" questions in category ${category}; retrying with mixed difficulty`);
      outcome = await this.requestWithRetry(amount, category);
    }
    if (outcome.responseCode !== CODE_SUCCESS) {
      throw new BadGatewayException(`Question bank could not supply the questions (code ${outcome.responseCode})`);
    }
    if (outcome.results.length < amount) {
      throw new BadGatewayException(
        `Question bank returned fewer questions than requested (${outcome.results.length}/${amount})`
      );
    }
    return shuffle(outcome.results.slice(0, amount).map((raw) => this.normalize(raw)));
  }
}
