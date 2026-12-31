export type specialRequestType = {
    project_id: string;
    expertise: string;
    starts_at: string;
    ends_at: string;
}

export type specialRequestResponseType = {
    id: number;
    project_id: string;
    expertise: string;
    starts_at: string;
    ends_at: string;
    status: string;
}