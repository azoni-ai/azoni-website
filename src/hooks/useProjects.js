import { useState, useMemo, useCallback } from 'react';

// The project list lives in src/data/projects.js. This hook used to read the
// Firestore 'projects' collection too, but only for view and star counts that
// no page shows, and that read pulled the Firebase SDK (about 80 KB
// compressed) into /projects and every project page. The pages now render from
// the static list alone.
import { projects as staticProjects, categories as staticCategories } from '../data/projects';

const sortProjects = (items) => [...items].sort((a, b) => {
  const orderA = a.displayOrder ?? 999;
  const orderB = b.displayOrder ?? 999;
  if (orderA !== orderB) return orderA - orderB;
  if (a.featured !== b.featured) return b.featured ? 1 : -1;
  return a.title.localeCompare(b.title);
});

const sortedProjects = sortProjects(staticProjects);

const categories = staticCategories || {
  all: "All Projects",
  ai: "AI & ML",
  fintech: "Fintech",
  web3: "Web3",
  web: "Web Apps",
  games: "Games"
};

const noop = () => {};

/**
 * The projects from src/data/projects.js, sorted for display, with a category
 * filter. The return shape is unchanged from the Firestore version, so callers
 * don't need to change: loading is always false and source is always 'static'.
 */
export const useProjects = (initialCategory = 'all') => {
  const [activeCategory, setActiveCategory] = useState(initialCategory);
  const allProjects = sortedProjects;

  // Filter projects by category
  const projects = useMemo(() => {
    if (activeCategory === 'all') {
      return allProjects;
    }
    return allProjects.filter(p => p.category === activeCategory);
  }, [allProjects, activeCategory]);

  // Change category handler
  const changeCategory = useCallback((category) => {
    setActiveCategory(category);
  }, []);

  // Get a single project by ID
  const getProject = useCallback((id) => {
    return allProjects.find(p => p.id === id);
  }, [allProjects]);

  // Get featured projects only
  const getFeatured = useCallback(() => {
    return allProjects.filter(p => p.featured);
  }, [allProjects]);

  return {
    projects,          // Filtered by active category
    allProjects,       // All projects unfiltered
    categories,        // Category map
    activeCategory,    // Current filter
    changeCategory,    // Function to change filter
    loading: false,
    error: null,
    source: 'static',
    getProject,
    getFeatured,
    refresh: noop
  };
};

export default useProjects;
