import AuthService from "src/services/AuthService";

const routes = [
  {
    path: "/",
    component: () => import("layouts/MainLayout.vue"),
    children: [
      // Quitamos la ruta vacía que cargaba IndexPage.vue
      {
        path: "login",
        component: () => import("pages/LoginPage.vue"),
      },
    ],
  },
  {
    path: "/stopsales",
    component: () => import("layouts/StopSalesLayout.vue"),
    children: [
      {
        path: "",
        component: () => import("pages/StopSalesPage.vue"),
        beforeEnter: (to, from, next) => {
          if (!AuthService.isAuthenticated()) {
            next("/login");
          } else {
            next();
          }
        },
      },
    ],
  },
  {
    path: "/monitor",
    component: () => import("layouts/MonitorLayout.vue"),
    children: [
      {
        path: "",
        component: () => import("pages/MonitorPage.vue"),
        beforeEnter: (to, from, next) => {
          if (!AuthService.isAuthenticated()) {
            next("/login");
          } else {
            next();
          }
        },
      },
    ],
  },
 {
    path: '/reports',
    component: () => import('layouts/ReportsLayout.vue'),
    children: [
      {
        path: '',
        name: 'Reports',
        component: () => import('pages/ReportsPage.vue'),
        beforeEnter: (to, from, next) => {
          if (!AuthService.isAuthenticated()) {
            next('/login');
          } else {
            next();
          }
        },
      },
    ],
  },
  {
    path: "/:catchAll(.*)*",
    component: () => import("pages/ErrorNotFound.vue"),
  },
];

export default routes;