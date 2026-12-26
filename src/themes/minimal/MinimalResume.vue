<script setup lang="ts">
import type { ResumeContent } from '../../content/resume.schema'
import CompensationDisplay from '../../components/CompensationDisplay.vue'
import ContactChannels from '../../components/ContactChannels.vue'
import ResumeDateRange from '../../components/ResumeDateRange.vue'
import SkillTagList from '../../components/SkillTagList.vue'
import type { PublicSensitiveData } from '../../lib/sensitive'
import './minimal.css'

defineProps<{
  resume: ResumeContent
  sensitive: PublicSensitiveData
}>()

const portraitUrl = '/images/profile.jpg'
</script>

<template>
  <div class="minimal-resume">
    <article
      class="minimal-sheet"
      aria-labelledby="resume-name"
    >
      <header class="minimal-masthead">
        <img
          class="minimal-portrait"
          :src="portraitUrl"
          width="400"
          height="400"
          :alt="`${resume.profile.name}的职业照`"
          decoding="async"
          fetchpriority="high"
        >
        <p class="minimal-kicker">
          Curriculum Vitae · 个人简历
        </p>
        <h1
          id="resume-name"
          class="minimal-name"
        >
          <span class="minimal-name__cn">{{ resume.profile.name }}</span>
          <span class="minimal-name__en">{{ resume.profile.englishName }}</span>
        </h1>
        <p class="minimal-headline">
          {{ resume.target.headline }}
        </p>
        <ul
          class="minimal-focus"
          aria-label="职业方向"
        >
          <li
            v-for="item in resume.target.focus"
            :key="item"
          >
            {{ item }}
          </li>
        </ul>
        <ul
          v-if="resume.socials.length > 0"
          class="minimal-socials"
          aria-label="社交主页"
        >
          <li
            v-for="social in resume.socials"
            :key="social.id"
          >
            <a
              :href="social.url"
              target="_blank"
              rel="noopener noreferrer"
            >
              {{ social.label }}
              <span aria-hidden="true">↗</span>
            </a>
          </li>
        </ul>
        <ContactChannels
          class="minimal-contacts"
          :contacts="sensitive.contacts"
        />
        <div class="minimal-appearance">
          <slot name="appearance" />
        </div>
      </header>

      <main class="minimal-main">
        <section
          class="minimal-section"
          aria-labelledby="minimal-summary-title"
        >
          <h2
            id="minimal-summary-title"
            class="minimal-section-title"
          >
            职业概述
          </h2>
          <p class="minimal-summary">
            {{ resume.target.summary }}
          </p>
        </section>

        <section
          class="minimal-section"
          aria-labelledby="minimal-experience-title"
        >
          <h2
            id="minimal-experience-title"
            class="minimal-section-title"
          >
            工作经历
          </h2>
          <ol class="minimal-experience">
            <li
              v-for="experience in resume.experience"
              :key="experience.id"
              class="minimal-entry"
            >
              <div class="minimal-entry__meta">
                <ResumeDateRange
                  class="minimal-date-range"
                  :start="experience.start"
                  :end="experience.end"
                  :current="experience.current"
                />
              </div>
              <div class="minimal-entry__body">
                <div class="minimal-role-row">
                  <h3 class="minimal-role">
                    {{ experience.role }}
                  </h3>
                  <span
                    v-if="experience.current"
                    class="minimal-current"
                  >当前</span>
                </div>
                <p class="minimal-company">
                  <a
                    v-if="experience.companyUrl"
                    :href="experience.companyUrl"
                    target="_blank"
                    rel="noopener noreferrer"
                  >{{ experience.company }}</a>
                  <span v-else>{{ experience.company }}</span>
                </p>
                <CompensationDisplay
                  class="minimal-compensation"
                  :entry="sensitive.compensation[experience.id]"
                />
                <ul class="minimal-highlights">
                  <li
                    v-for="(highlight, index) in experience.highlights"
                    :key="`${experience.id}-highlight-${index}`"
                  >
                    {{ highlight }}
                  </li>
                </ul>
                <SkillTagList
                  v-if="experience.skills.length > 0"
                  class="minimal-entry__skills"
                  :items="experience.skills"
                  :label="`${experience.company}相关技能`"
                />
              </div>
            </li>
          </ol>
        </section>

        <section
          v-if="resume.education.length > 0"
          class="minimal-section"
          aria-labelledby="minimal-education-title"
        >
          <h2
            id="minimal-education-title"
            class="minimal-section-title"
          >
            教育背景
          </h2>
          <ol class="minimal-education">
            <li
              v-for="education in resume.education"
              :key="education.id"
              class="minimal-education__item"
            >
              <p class="minimal-education__years">
                <time :datetime="String(education.startYear)">{{ education.startYear }}</time>
                <span aria-hidden="true">—</span>
                <time :datetime="String(education.endYear)">{{ education.endYear }}</time>
              </p>
              <div>
                <p class="minimal-education__kind">
                  {{ education.kind === 'degree' ? '学历教育' : '在线课程' }}
                </p>
                <h3 class="minimal-education__credential">
                  {{ education.credential }}
                </h3>
                <p class="minimal-education__institution">
                  {{ education.institution }}
                </p>
                <p
                  v-if="education.details"
                  class="minimal-education__details"
                >
                  {{ education.details }}
                </p>
              </div>
            </li>
          </ol>
        </section>

        <section
          class="minimal-section"
          aria-labelledby="minimal-skills-title"
        >
          <h2
            id="minimal-skills-title"
            class="minimal-section-title"
          >
            专业能力
          </h2>
          <div class="minimal-skills-grid">
            <div
              v-for="group in resume.skills"
              :key="group.id"
              class="minimal-skill-group"
            >
              <h3 class="minimal-skill-group__title">
                {{ group.label }}
              </h3>
              <SkillTagList
                :items="group.items"
                :label="group.label"
                tone="quiet"
              />
            </div>
          </div>
        </section>

        <section
          v-if="resume.languages.length > 0 || resume.interests.length > 0"
          class="minimal-section"
          aria-labelledby="minimal-other-title"
        >
          <h2
            id="minimal-other-title"
            class="minimal-section-title"
          >
            其他信息
          </h2>
          <div class="minimal-meta-grid">
            <div v-if="resume.languages.length > 0">
              <h3 class="minimal-meta-title">
                语言能力
              </h3>
              <ul class="minimal-languages">
                <li
                  v-for="language in resume.languages"
                  :key="language.name"
                >
                  <span class="minimal-language-name">{{ language.name }}</span>
                  <span class="minimal-language-level">{{ language.level }}</span>
                </li>
              </ul>
            </div>
            <div v-if="resume.interests.length > 0">
              <h3 class="minimal-meta-title">
                兴趣与关注
              </h3>
              <SkillTagList
                :items="resume.interests"
                label="兴趣与关注"
                tone="quiet"
              />
            </div>
          </div>
        </section>

        <footer class="minimal-footer">
          <p>{{ resume.profile.name }} · {{ resume.profile.englishName }}</p>
          <a href="#top">回到顶部</a>
        </footer>
      </main>
    </article>
  </div>
</template>
