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
}

export interface Response {
    status(code: number): Response;
    set(field: string | Record<string, string>, value?: string): Response;
    json(body: any): any;
    send(body: any): any;
}
