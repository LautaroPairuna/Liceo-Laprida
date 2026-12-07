import { Controller, Get, Param, Query } from "@nestjs/common";
import { SkipThrottle } from "@nestjs/throttler";
import { parseBrand } from "./brand-content.js";
import { SiteService } from "./site.service.js";

@SkipThrottle()
@Controller("site")
export class SiteController {
  constructor(private readonly site: SiteService) {}

  @Get()
  all(@Query("marca") marca?: string) {
    return this.site.site(parseBrand(marca));
  }

  @Get("courses/:id")
  course(@Param("id") id: string) {
    return this.site.course(id);
  }
}
