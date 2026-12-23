import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { Project } from "@/lib/types";
import { Blog } from "@/lib/types";
import { staticProjects, type StaticProject } from "@/content/projects";
import { staticPosts } from "@/content/posts";

function findStaticProject(id: string, title?: string): StaticProject | undefined {
  const normalizedTitle = title?.trim().toLowerCase();

  return staticProjects.find(
    (project) =>
      project.id === id ||
      (normalizedTitle !== undefined &&
        [project.title, ...(project.aliases ?? [])].some(
          (alias) => alias.trim().toLowerCase() === normalizedTitle
        ))
  );
}

function mapStaticProject(project: StaticProject): Project {
  return {
    id: project.id,
    title: project.title,
    description: project.description,
    summary: project.summary,
    images: project.images ?? [],
    code_url: project.github_url,
    demo_url: project.live_url,
    tags: project.tags,
    created_at: project.created_at,
  };
}

// Fetch single project by ID
export async function getBlogById(id: string): Promise<Blog | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("blogs")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !data) {
    console.error(`Error fetching blog post ${id}:`, error);
    return null;
  }

  // Flatten images
  return {
    ...data,
    images: data.blog_images 
      ? data.blog_images.map((img: { url: string }) => img.url) 
      : [],
  };
}

// Fetch single project by ID
export async function getProjectById(id: string): Promise<Project | null> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("projects")
      .select(`
        *,
        project_images (
          url
        )
      `)
      .eq("id", id)
      .maybeSingle();

    if (error) {
      console.error(`Error fetching project ${id}:`, error);
    } else if (data) {
      const images = data.project_images?.map((img: { url: string }) => img.url) ?? [];
      const fallbackImages = findStaticProject(data.id, data.title)?.images ?? [];

      return {
        ...data,
        images: images.length > 0 ? images : fallbackImages,
      };
    }
  } catch (error) {
    console.error(`Error fetching project ${id}:`, error);
  }

  const staticProject = findStaticProject(id);
  return staticProject ? mapStaticProject(staticProject) : null;
}


export async function getBlogs(): Promise<Blog[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("blogs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(3);

    if (!error && data && data.length > 0) {
      return data as Blog[];
    }
  } catch {
    // Supabase unavailable — fall back to static content
  }

  // Fallback: static posts from content/posts.ts
  return staticPosts.map((p) => ({
    id: p.id,
    title: p.title,
    content: p.content,
    cover_url: p.cover_url ?? null,
    created_at: p.created_at,
  }));
}

export async function getProjects(): Promise<Project[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("projects")
      .select(`
        *,
        project_images (
          url
        )
      `)
      .order("created_at", { ascending: false });

    if (!error && data && data.length > 0) {
      return data.map((p: any) => {
        const images =
          p.project_images?.map((img: { url: string }) => img.url) ?? [];
        const fallbackImages = findStaticProject(p.id, p.title)?.images ?? [];

        return {
          ...p,
          images: images.length > 0 ? images : fallbackImages,
        };
      });
    }
  } catch {
    // Supabase unavailable — fall back to static content
  }

  // Fallback: static projects from content/projects.ts
  return staticProjects.map(mapStaticProject);
}

export async function fetchAdminDashboardData() {
  const supabase = await createClient(); // Ensure this is your Server Client creator

  // 1. Security Check (Server Side)
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    redirect("/login"); // Throws a NEXT_REDIRECT error, halting execution immediately
  }

  // 2. Parallel Fetching with Count Optimization
  // usage of head: true means we get the count but NOT the actual row data (saves bandwidth)
  const [
    projects, 
    blogs, 
    activities,
    messages, 
    testimonials, 
    skills, 
    certs
  ] = await Promise.all([
    supabase.from("projects").select("*", { count: "exact", head: true }),
    supabase.from("blogs").select("*", { count: "exact", head: true }),
    // We actually need data for activities, so no head: true here
    supabase
      .from("activity_log")
      .select("*")
      .order("timestamp", { ascending: false })
      .limit(10), 
    // Placeholders for now (assuming tables exist, otherwise remove)
    supabase.from("messages").select("*", { count: "exact", head: true }),
    supabase.from("testimonials").select("*", { count: "exact", head: true }),
    supabase.from("skills").select("*", { count: "exact", head: true }),
    supabase.from("certificates").select("*", { count: "exact", head: true }),
  ]);

  return {
    projectsCount: projects.count ?? 0,
    blogsCount: blogs.count ?? 0,
    messagesCount: messages.count ?? 0,
    testimonialsCount: testimonials.count ?? 0,
    skillsCount: skills.count ?? 0,
    certCount: certs.count ?? 0,
    activities: activities.data ?? [],
  };
}