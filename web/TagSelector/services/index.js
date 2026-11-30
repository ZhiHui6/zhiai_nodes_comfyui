export { 
    fuzzyMatch, 
    searchTags, 
    searchTagsInCategory,
    getRecentSearches, 
    addRecentSearch, 
    clearRecentSearches 
} from './searchService.js';

export { 
    convertTagsFormat, 
    hasDeepNesting, 
    loadTagsData, 
    getDefaultTagsData, 
    getTagsFromCategoryPath, 
    extractAllTagsFromObject, 
    getAllAvailableTags, 
    findTagsByCategory, 
    clearTagsCache 
} from './tagService.js';
