const Student = require("../models/Student");
const Classroom = require("../models/Classroom");
const SubjectMark = require("../models/SubjectMark");

async function getAcademicRecords(studentId = null) {

    const filter = studentId ? { _id: studentId } : {};

    const students = await Student.find(filter)
        .sort({ enrolledAt: -1, _id: 1 })
        .lean();

    const classrooms = await Classroom.find({
        isActive: true
    }).lean();

    const marks = await SubjectMark.find({
        studentId: {
            $in: students.map(student => student._id)
        },
        classroomId: {
            $in: classrooms.map(classroom => classroom._id)
        }
    }).lean();

    const markMap = new Map(
        marks.map(mark => [
            String(mark.studentId) + ":" +
            String(mark.classroomId),
            mark
        ])
    );

    return students.map(student => {

        const matching = student.isActive
            ? classrooms.filter(classroom =>
                student.department === classroom.department &&
                student.semester === classroom.semester &&
                student.section === classroom.section
            )
            : [];

        const subjectCounts = new Map();

        for (const classroom of matching) {
            const code = classroom.subjectCode;

            subjectCounts.set(
                code,
                (subjectCounts.get(code) || 0) + 1
            );
        }

        const assessments = matching.map(classroom => {

            const key =
                String(student._id) + ":" +
                String(classroom._id);

            const saved = markMap.get(key);

            const mark = saved &&
                String(saved.facultyId) ===
                String(classroom.facultyId)
                ? saved
                : null;

            const score =
                typeof mark?.score === "number" &&
                Number.isFinite(mark.score) &&
                mark.score >= 0 &&
                mark.score <= 100
                    ? mark.score
                    : null;

            const duplicate =
                subjectCounts.get(classroom.subjectCode) > 1;

            return {
                classroomId: classroom._id,
                subject: classroom.subjectName,
                subjectCode: classroom.subjectCode,
                ia1: mark?.ia1 ?? null,
                ia2: mark?.ia2 ?? null,
                assignment: mark?.assignment ?? null,
                score,
                duplicateSubject: duplicate,
                status: score === null
                    ? "Pending"
                    : [mark.ia1, mark.ia2, mark.assignment]
                        .some(value => value == null)
                        ? "Legacy total"
                        : "Evaluated"
            };
        });

        const evaluated = assessments.filter(
            mark =>
                mark.score !== null &&
                !mark.duplicateSubject
        );

        const average = evaluated.length
            ? evaluated.reduce(
                (sum, mark) => sum + mark.score, 0
            ) / evaluated.length
            : null;

        return {
            ...student,
            legacyMarks: student.marks || [],
            assessments,
            evaluatedMarks: evaluated,
            academicAverage: average,
            totalSubjects: subjectCounts.size,
            evaluatedSubjects: evaluated.length,
            duplicateSubjects: [...subjectCounts.entries()]
                .filter(([code, count]) => count > 1)
                .map(([code]) => code)
        };
    });
}


module.exports = { getAcademicRecords };

