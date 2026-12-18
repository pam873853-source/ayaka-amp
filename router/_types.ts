/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 */
// Tipe minimal Request/Response (kompatibel dengan Vercel Serverless & Express)
export interface Request {
    method?: string;
    query: Record<string, any>;
    body: Record<string, any>;
    headers: Record<string, any>;
    apiKey?: string;   // API key pemanggil (untuk membuat link proxy)
    baseUrl?: string;  // https://ayakasync-am.my.id/api/v1
}

export interface Response {
    status(code: number): Response;
    set(field: string | Record<string, string>, value?: string): Response;
    json(body: any): any;
    send(body: any): any;
    // Stream body besar (video) langsung ke client tanpa batas 4.5MB
    stream?(body: ReadableStream<Uint8Array>, code: number, headers: Record<string, string>): Promise<any>;
}
