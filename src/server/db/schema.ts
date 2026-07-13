import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";

export const processors = sqliteTable("processors", {
  id: text("id").primaryKey(),
  brand: text("brand").notNull(),
  name: text("name").notNull(),
  maxClockMhz: integer("max_clock_mhz").notNull(),
  cores: integer("cores").notNull(),
  threads: integer("threads").notNull(),
  coreDetails: text("core_details").notNull(),
  gpu: text("gpu").notNull(),
  announcedOn: text("announced_on").notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const variantGroups = sqliteTable("variant_groups", {
  id: text("id").primaryKey(),
  name: text("name"),
  createdAt: text("created_at").notNull(),
});

export const phones = sqliteTable("phones", {
  id: text("id").primaryKey(),
  brand: text("brand").notNull(),
  model: text("model").notNull(),
  releasedOn: text("released_on").notNull(),
  weightG: integer("weight_g").notNull(),
  ipRating: text("ip_rating").notNull(),
  os: text("os").notNull(),
  processorId: text("processor_id").notNull(),
  refreshHz: integer("refresh_hz").notNull(),
  screenInches: real("screen_inches").notNull(),
  resolutionW: integer("resolution_w").notNull(),
  resolutionH: integer("resolution_h").notNull(),
  storageGb: integer("storage_gb").notNull(),
  ramGb: integer("ram_gb").notNull(),
  storageSpeed: text("storage_speed").notNull(),
  batteryMah: integer("battery_mah").notNull(),
  chargeWatt: integer("charge_watt").notNull(),
  euBatteryEndurance: text("eu_battery_endurance").notNull(),
  euBatteryEnduranceMinutes: integer("eu_battery_endurance_minutes").notNull(),
  stereoSpeakers: integer("stereo_speakers", { mode: "boolean" }).notNull(),
  wifi: text("wifi").notNull(),
  bluetooth: text("bluetooth").notNull(),
  usbSpeed: text("usb_speed").notNull(),
  cameraBackText: text("camera_back_text").notNull(),
  cameraFrontText: text("camera_front_text").notNull(),
  price: real("price").notNull(),
  currency: text("currency").notNull().default("CHF"),
  buyUrl: text("buy_url").notNull(),
  buyStore: text("buy_store").notNull(),
  imageOriginalUrl: text("image_original_url"),
  imagePath: text("image_path"),
  notes: text("notes"),
  variantGroupId: text("variant_group_id"),
  isBase: integer("is_base", { mode: "boolean" }).notNull().default(true),
  variantSortOrder: integer("variant_sort_order").notNull().default(0),
  overridesJson: text("overrides_json"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const benchmarkTypes = sqliteTable("benchmark_types", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  version: text("version").notNull(),
  category: text("category").notNull(),
  unit: text("unit").notNull().default("score"),
  higherIsBetter: integer("higher_is_better", { mode: "boolean" }).notNull().default(true),
  description: text("description"),
  createdAt: text("created_at").notNull(),
});

export const processorBenchmarks = sqliteTable("processor_benchmarks", {
  id: text("id").primaryKey(),
  processorId: text("processor_id").notNull(),
  benchmarkTypeId: text("benchmark_type_id").notNull(),
  score: real("score").notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const benchmarkTypeStats = sqliteTable("benchmark_type_stats", {
  benchmarkTypeId: text("benchmark_type_id").primaryKey(),
  maxScore: real("max_score").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const customFieldDefs = sqliteTable("custom_field_defs", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  label: text("label").notNull(),
  type: text("type").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: text("created_at").notNull(),
});

export const phoneCustomValues = sqliteTable("phone_custom_values", {
  id: text("id").primaryKey(),
  phoneId: text("phone_id").notNull(),
  customFieldId: text("custom_field_id").notNull(),
  valueNumber: real("value_number"),
  valueBoolean: integer("value_boolean", { mode: "boolean" }),
});

export const filterProfiles = sqliteTable("filter_profiles", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  name: text("name").notNull(),
  filtersJson: text("filters_json").notNull(),
  sortJson: text("sort_json"),
  columnsJson: text("columns_json"),
  createdAt: text("created_at").notNull(),
});

export const userPreferences = sqliteTable("user_preferences", {
  userId: text("user_id").primaryKey(),
  visibleColumns: text("visible_columns").notNull(),
  aggregateBenchmarkTypeIds: text("aggregate_benchmark_type_ids"),
  groupVariants: integer("group_variants", { mode: "boolean" }).notNull().default(false),
  pageSize: integer("page_size").default(50),
});
