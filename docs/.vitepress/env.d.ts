declare module "*.vue" {
  import type { DefineComponent } from "vue";
  const component: DefineComponent<object, object, unknown>;
  export default component;
}

// theme/index.ts 中通过 app.component() 全局注册的组件，让模板与 IDE 识别其真实类型
declare module "vue" {
  export interface GlobalComponents {
    BackToTop: (typeof import("./theme/components/BackToTop.vue"))["default"];
    HeroFeatured: (typeof import("./theme/components/HeroFeatured.vue"))["default"];
    HomePosts: (typeof import("./theme/components/HomePosts.vue"))["default"];
    NotFound: (typeof import("./theme/components/NotFound.vue"))["default"];
    PagefindSearch: (typeof import("./theme/components/PagefindSearch.vue"))["default"];
    PostCard: (typeof import("./theme/components/PostCard.vue"))["default"];
    PostFooter: (typeof import("./theme/components/PostFooter.vue"))["default"];
    PostNav: (typeof import("./theme/components/PostNav.vue"))["default"];
    PostsArchivePage: (typeof import("./theme/components/PostsArchivePage.vue"))["default"];
    ShareButtons: (typeof import("./theme/components/ShareButtons.vue"))["default"];
  }
}

export {};
