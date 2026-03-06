export interface SecretStore {
  get(path: string): Promise<string>;
  put(path: string, value: string): Promise<void>;
  delete(path: string): Promise<void>;
}
