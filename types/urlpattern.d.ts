type URLPatternInput = string | Record<string, string | undefined>;
type URLPatternResult = Record<string, unknown>;
interface URLPatternOptions { ignoreCase?: boolean }
declare class URLPattern {
  constructor(input?: URLPatternInput, baseURLOrOptions?: string | URLPatternOptions, options?: URLPatternOptions);
  test(input?: URLPatternInput, baseURL?: string): boolean;
  exec(input?: URLPatternInput, baseURL?: string): URLPatternResult | null;
}
