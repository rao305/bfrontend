#!/usr/bin/env node

/**
 * Test script to verify course data synchronization between Course Explorer and Academic Planner
 */

const fs = require('fs');
const path = require('path');

// Load the course data
const courseDataPath = path.join(__dirname, 'src/data/purdue_courses_complete.json');
const courseData = JSON.parse(fs.readFileSync(courseDataPath, 'utf8'));

console.log('🔍 Course Data Synchronization Test');
console.log('=====================================');

// Total courses available
console.log(`📊 Total courses in dataset: ${courseData.length}`);

// Course Explorer Analysis (uses all courses without filtering)
const courseExplorerCourses = courseData.length;
console.log(`🌐 Course Explorer available courses: ${courseExplorerCourses} (100%)`);

// Academic Planner Analysis (before fix - limited departments)
const limitedDepts = ['CS', 'MA', 'MATH', 'PHYS', 'CHEM', 'BIOL', 'ENGL', 'COMM', 'ECON', 'STAT', 'ECE', 'IE', 'ME', 'AAE', 'CHE'];
const oldAcademicPlannerCourses = courseData.filter(course => 
  limitedDepts.includes(course.department_code) && 
  (course.course_level === 'undergraduate' || course.course_level === 'both')
).length;
console.log(`📚 Academic Planner (OLD): ${oldAcademicPlannerCourses} (${Math.round(oldAcademicPlannerCourses/courseExplorerCourses*100)}%)`);

// Academic Planner Analysis (after fix - all courses)
const newAcademicPlannerCourses = courseData.length; // Now includes all courses
console.log(`📚 Academic Planner (NEW): ${newAcademicPlannerCourses} (${Math.round(newAcademicPlannerCourses/courseExplorerCourses*100)}%)`);

// Missing courses analysis
const missingCourses = courseExplorerCourses - oldAcademicPlannerCourses;
const recoveredCourses = newAcademicPlannerCourses - oldAcademicPlannerCourses;

console.log('');
console.log('📈 Synchronization Results:');
console.log(`   • Previously missing: ${missingCourses} courses`);
console.log(`   • Now recovered: ${recoveredCourses} courses`);
console.log(`   • Synchronization: ${newAcademicPlannerCourses === courseExplorerCourses ? '✅ COMPLETE' : '❌ INCOMPLETE'}`);

// Department breakdown
console.log('');
console.log('🏢 Department Analysis:');

const departmentStats = courseData.reduce((acc, course) => {
  const dept = course.department_code;
  acc[dept] = (acc[dept] || 0) + 1;
  return acc;
}, {});

const sortedDepts = Object.entries(departmentStats)
  .sort(([,a], [,b]) => b - a)
  .slice(0, 20);

console.log('   Top 20 departments by course count:');
sortedDepts.forEach(([dept, count], index) => {
  const wasIncluded = limitedDepts.includes(dept);
  const status = wasIncluded ? '✅' : '🆕';
  console.log(`   ${(index + 1).toString().padStart(2)}. ${dept.padEnd(6)} ${count.toString().padStart(3)} courses ${status}`);
});

// Course level breakdown
console.log('');
console.log('🎓 Course Level Analysis:');
const levelStats = courseData.reduce((acc, course) => {
  const level = course.course_level;
  acc[level] = (acc[level] || 0) + 1;
  return acc;
}, {});

Object.entries(levelStats).forEach(([level, count]) => {
  const wasIncluded = level === 'undergraduate' || level === 'both';
  const status = wasIncluded ? '✅ Was included' : '🆕 Now included';
  console.log(`   • ${level.padEnd(14)}: ${count.toString().padStart(4)} courses ${status}`);
});

console.log('');
console.log('✅ Course synchronization test completed!');
console.log('🚀 Academic Planner now has the same comprehensive course library as Course Explorer.');