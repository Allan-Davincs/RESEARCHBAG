import { z } from 'zod';
export declare const projectInput: z.ZodObject<{
    title: z.ZodString;
    summary: z.ZodString;
    body: z.ZodDefault<z.ZodString>;
    field: z.ZodString;
    countryCode: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$strip>;
export declare const updateProjectInput: z.ZodObject<{
    title: z.ZodOptional<z.ZodString>;
    summary: z.ZodOptional<z.ZodString>;
    body: z.ZodOptional<z.ZodDefault<z.ZodString>>;
    field: z.ZodOptional<z.ZodString>;
    countryCode: z.ZodOptional<z.ZodOptional<z.ZodNullable<z.ZodString>>>;
}, z.core.$strip>;
export declare const publicationSearchInput: z.ZodObject<{
    q: z.ZodOptional<z.ZodString>;
    field: z.ZodOptional<z.ZodString>;
    country: z.ZodOptional<z.ZodString>;
    sort: z.ZodDefault<z.ZodEnum<{
        newest: "newest";
        oldest: "oldest";
    }>>;
    cursor: z.ZodOptional<z.ZodString>;
    limit: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
}, z.core.$strip>;
export declare const profileInput: z.ZodObject<{
    displayName: z.ZodOptional<z.ZodString>;
    bio: z.ZodOptional<z.ZodString>;
    institution: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$strip>;
export declare const invitationInput: z.ZodObject<{
    email: z.ZodEmail;
    role: z.ZodDefault<z.ZodEnum<{
        EDITOR: "EDITOR";
        VIEWER: "VIEWER";
    }>>;
    isAuthor: z.ZodDefault<z.ZodBoolean>;
}, z.core.$strip>;
export declare const publicationReportInput: z.ZodObject<{
    reason: z.ZodEnum<{
        INACCURATE: "INACCURATE";
        PLAGIARISM: "PLAGIARISM";
        HARMFUL: "HARMFUL";
        OTHER: "OTHER";
    }>;
    details: z.ZodString;
}, z.core.$strip>;
