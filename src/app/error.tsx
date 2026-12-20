"use client";
import {PublicPage} from "@/components/public-page/PublicPage";
import {Button,ButtonLink} from "@/components/reusable-ui/ui";
export default function ErrorPage({reset}:{reset:()=>void}){return <PublicPage title="Service unavailable"><p>Check your environment configuration or try again. The standalone demo does not require credentials.</p><Button onClick={reset}>Try again</Button><ButtonLink href="/demo" variant="secondary">Open demo</ButtonLink></PublicPage>;}
